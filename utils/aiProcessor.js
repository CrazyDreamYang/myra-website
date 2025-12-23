const OpenAI = require('openai');
const Analysis = require('../models/Analysis');
const File = require('../models/File');

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Run analysis on uploaded files
const runAnalysis = async (analysisId) => {
  try {
    const analysis = await Analysis.findById(analysisId)
      .populate('files')
      .populate('createdBy');

    if (!analysis) {
      throw new Error('Analysis not found');
    }

    // Update status to processing
    analysis.status = 'processing';
    analysis.processingInfo.startedAt = new Date();
    await analysis.save();

    // Get all file contents
    const fileContents = [];
    for (const file of analysis.files) {
      if (file.status === 'processed' && file.content) {
        fileContents.push({
          filename: file.originalName,
          content: file.content.substring(0, 50000) // Limit content length
        });
      }
    }

    if (fileContents.length === 0) {
      throw new Error('No processed files available for analysis');
    }

    // Prepare prompt based on analysis type
    const prompt = generateAnalysisPrompt(analysis, fileContents);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "system",
          content: "You are MyRA, an AI research assistant specialized in qualitative analysis. You provide thorough, accurate, and insightful analysis of research documents. Always maintain academic rigor and provide evidence-based insights."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 4000,
      temperature: 0.3
    });

    const aiResponse = completion.choices[0].message.content;

    // Parse AI response and structure results
    const results = parseAnalysisResponse(aiResponse, analysis.type);

    // Update analysis with results
    analysis.results = results;
    analysis.status = 'completed';
    analysis.processingInfo.completedAt = new Date();
    analysis.processingInfo.duration = analysis.processingInfo.completedAt - analysis.processingInfo.startedAt;
    analysis.processingInfo.aiModel = 'gpt-4-turbo-preview';
    analysis.processingInfo.tokensUsed = completion.usage?.total_tokens || 0;
    analysis.processingInfo.cost = calculateCost(completion.usage);

    await analysis.save();

    // Update file analysis counts
    for (const file of analysis.files) {
      await file.incrementAnalysisCount();
    }

    console.log(`Analysis ${analysisId} completed successfully`);
  } catch (error) {
    console.error(`Error running analysis ${analysisId}:`, error);
    
    // Update analysis status to failed
    try {
      const analysis = await Analysis.findById(analysisId);
      if (analysis) {
        analysis.status = 'failed';
        analysis.processingInfo.completedAt = new Date();
        if (analysis.processingInfo.startedAt) {
          analysis.processingInfo.duration = analysis.processingInfo.completedAt - analysis.processingInfo.startedAt;
        }
        await analysis.save();
      }
    } catch (updateError) {
      console.error('Error updating failed analysis:', updateError);
    }
    
    throw error;
  }
};

// Generate analysis prompt based on type and research question
const generateAnalysisPrompt = (analysis, fileContents) => {
  const { researchQuestion, type, settings } = analysis;
  
  let prompt = `Research Question: ${researchQuestion}\n\n`;
  prompt += `Analysis Type: ${type}\n\n`;
  prompt += `Files to analyze (${fileContents.length} files):\n\n`;

  fileContents.forEach((file, index) => {
    prompt += `File ${index + 1}: ${file.filename}\n`;
    prompt += `Content: ${file.content}\n\n`;
  });

  switch (type) {
    case 'thematic':
      prompt += `Please provide a comprehensive thematic analysis that includes:
1. A detailed report (${settings.maxWords || 15000} words maximum)
2. Key themes identified with descriptions and examples
3. Insights and patterns discovered
4. Recommendations for further research
5. Statistical summary of findings

Format your response as structured JSON with the following keys:
- report: The main analysis report
- summary: A brief summary (500 words max)
- themes: Array of theme objects with name, description, frequency, confidence, examples
- insights: Array of key insights
- recommendations: Array of recommendations
- statistics: Object with totalWords, totalFiles, confidenceScore`;
      break;

    case 'quantitative':
      prompt += `Please provide a quantitative analysis that includes:
1. Statistical analysis of the data
2. Frequency counts and patterns
3. Numerical insights and trends
4. Data-driven recommendations

Format your response as structured JSON with the same keys as thematic analysis, but focus on quantitative findings.`;
      break;

    case 'comprehensive':
      prompt += `Please provide a comprehensive analysis that includes:
1. Both thematic and quantitative analysis
2. Cross-references between different files
3. Detailed insights and patterns
4. Comprehensive recommendations
5. Future research directions

Format your response as structured JSON with the same keys as thematic analysis, but provide the most thorough analysis possible.`;
      break;

    default:
      prompt += `Please provide a thorough analysis of the provided documents addressing the research question.`;
  }

  return prompt;
};

// Parse AI response into structured format
const parseAnalysisResponse = (response, type) => {
  try {
    // Try to parse as JSON first
    const parsed = JSON.parse(response);
    return {
      report: parsed.report || response,
      summary: parsed.summary || '',
      themes: parsed.themes || [],
      insights: parsed.insights || [],
      recommendations: parsed.recommendations || [],
      statistics: {
        totalWords: parsed.statistics?.totalWords || 0,
        totalFiles: parsed.statistics?.totalFiles || 0,
        processingTime: 0,
        confidenceScore: parsed.statistics?.confidenceScore || 0.8
      }
    };
  } catch (error) {
    // If JSON parsing fails, structure the response manually
    return {
      report: response,
      summary: response.substring(0, 500) + '...',
      themes: [],
      insights: [],
      recommendations: [],
      statistics: {
        totalWords: response.split(' ').length,
        totalFiles: 1,
        processingTime: 0,
        confidenceScore: 0.7
      }
    };
  }
};

// Calculate API cost based on usage
const calculateCost = (usage) => {
  if (!usage) return 0;
  
  // GPT-4 Turbo pricing (as of 2024)
  const inputCostPer1K = 0.01; // $0.01 per 1K input tokens
  const outputCostPer1K = 0.03; // $0.03 per 1K output tokens
  
  const inputCost = (usage.prompt_tokens / 1000) * inputCostPer1K;
  const outputCost = (usage.completion_tokens / 1000) * outputCostPer1K;
  
  return inputCost + outputCost;
};

// Generate analysis summary for dashboard
const generateAnalysisSummary = async (userId) => {
  try {
    const analyses = await Analysis.find({ createdBy: userId })
      .sort({ createdAt: -1 })
      .limit(10);

    const summary = {
      totalAnalyses: await Analysis.countDocuments({ createdBy: userId }),
      completedAnalyses: await Analysis.countDocuments({ 
        createdBy: userId, 
        status: 'completed' 
      }),
      pendingAnalyses: await Analysis.countDocuments({ 
        createdBy: userId, 
        status: 'pending' 
      }),
      recentAnalyses: analyses.map(analysis => ({
        id: analysis._id,
        title: analysis.title,
        status: analysis.status,
        createdAt: analysis.createdAt,
        type: analysis.type
      }))
    };

    return summary;
  } catch (error) {
    console.error('Error generating analysis summary:', error);
    throw error;
  }
};

module.exports = {
  runAnalysis,
  generateAnalysisPrompt,
  parseAnalysisResponse,
  calculateCost,
  generateAnalysisSummary
};
