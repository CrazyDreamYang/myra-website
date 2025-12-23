const express = require('express');
const router = express.Router();

// 支持本地模型（Ollama）和云端模型（OpenAI）
const useLocalModel = process.env.USE_LOCAL_MODEL === 'true';
const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5';

let openai = null;

// 如果使用云端模型，初始化 OpenAI
if (!useLocalModel) {
  const OpenAI = require('openai');
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

// 调用本地模型（Ollama）
async function callLocalModel(messages, options = {}) {
  const axios = require('axios');
  
  try {
    const response = await axios.post(`${ollamaBaseUrl}/api/chat`, {
      model: ollamaModel,
      messages: messages,
      stream: false,
      options: {
        temperature: options.temperature || 0.7,
        num_predict: options.max_tokens || 2000
      }
    });
    
    return {
      content: response.data.message.content,
      usage: {
        prompt_tokens: response.data.prompt_eval_count || 0,
        completion_tokens: response.data.eval_count || 0,
        total_tokens: (response.data.prompt_eval_count || 0) + (response.data.eval_count || 0)
      }
    };
  } catch (error) {
    throw new Error(`Local model error: ${error.message}`);
  }
}

// 调用云端模型（OpenAI）
async function callCloudModel(messages, options = {}) {
  const completion = await openai.chat.completions.create({
    model: options.model || 'gpt-4-turbo-preview',
    messages: messages,
    max_tokens: options.max_tokens || 2000,
    temperature: options.temperature || 0.7
  });
  
  return {
    content: completion.choices[0].message.content,
    usage: completion.usage
  };
}

// 统一的AI调用函数
async function callAI(messages, options = {}) {
  if (useLocalModel) {
    return await callLocalModel(messages, options);
  } else {
    return await callCloudModel(messages, options);
  }
}

// @desc    Simple AI chat/test endpoint (支持本地和云端模型)
// @route   POST /api/ai/chat
// @access  Public (for testing)
router.post('/chat', async (req, res, next) => {
  try {
    const { message, model, temperature = 0.7 } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // 检查配置
    if (!useLocalModel && !process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: 'OpenAI API key is not configured. Please set OPENAI_API_KEY in .env file, or set USE_LOCAL_MODEL=true to use local model'
      });
    }

    if (useLocalModel) {
      // 检查 Ollama 是否运行
      try {
        const axios = require('axios');
        await axios.get(`${ollamaBaseUrl}/api/tags`);
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: `Ollama is not running. Please start Ollama: ollama serve, or install: https://ollama.com`
        });
      }
    }

    // 准备消息
    const messages = [
      {
        role: "system",
        content: "You are a helpful AI assistant. Provide clear, accurate, and helpful responses."
      },
      {
        role: "user",
        content: message
      }
    ];

    // 调用AI
    const result = await callAI(messages, {
      model: model,
      temperature: temperature,
      max_tokens: 2000
    });

    res.status(200).json({
      success: true,
      response: result.content,
      usage: result.usage,
      model: useLocalModel ? ollamaModel : (model || 'gpt-4-turbo-preview'),
      mode: useLocalModel ? 'local' : 'cloud'
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get AI response',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @desc    Analyze text directly (支持本地和云端模型)
// @route   POST /api/ai/analyze
// @access  Public (for testing)
router.post('/analyze', async (req, res, next) => {
  try {
    const { text, question, type = 'thematic' } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Text content is required'
      });
    }

    // 检查配置
    if (!useLocalModel && !process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: 'OpenAI API key is not configured'
      });
    }

    // 准备提示词
    let prompt = `Please analyze the following text`;
    if (question) {
      prompt += ` to answer this question: ${question}`;
    }
    prompt += `.\n\nText content:\n${text.substring(0, 10000)}\n\n`;
    
    if (type === 'thematic') {
      prompt += 'Provide a thematic analysis with key themes, insights, and recommendations.';
    } else if (type === 'summary') {
      prompt += 'Provide a comprehensive summary of the text.';
    } else {
      prompt += 'Provide a detailed analysis of the text.';
    }

    // 准备消息
    const messages = [
      {
        role: "system",
        content: "You are MyRA, an AI research assistant specialized in qualitative analysis. Provide thorough, accurate, and insightful analysis."
      },
      {
        role: "user",
        content: prompt
      }
    ];

    // 调用AI
    const result = await callAI(messages, {
      temperature: 0.3,
      max_tokens: 3000
    });

    res.status(200).json({
      success: true,
      analysis: result.content,
      usage: result.usage,
      mode: useLocalModel ? 'local' : 'cloud'
    });
  } catch (error) {
    console.error('AI analyze error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to analyze text',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @desc    Get available models
// @route   GET /api/ai/models
// @access  Public
router.get('/models', async (req, res, next) => {
  try {
    if (useLocalModel) {
      // 获取本地可用模型
      try {
        const axios = require('axios');
        const response = await axios.get(`${ollamaBaseUrl}/api/tags`);
        const models = response.data.models.map(m => m.name);
        res.json({
          success: true,
          mode: 'local',
          models: models,
          current: ollamaModel
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Ollama is not running. Please start Ollama: ollama serve'
        });
      }
    } else {
      // 云端模型列表
      res.json({
        success: true,
        mode: 'cloud',
        models: [
          'gpt-4-turbo-preview',
          'gpt-4',
          'gpt-3.5-turbo'
        ],
        current: 'gpt-4-turbo-preview'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;

