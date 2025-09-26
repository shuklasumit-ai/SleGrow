import express from 'express';
import { Storage } from '../storage';
import { 
  insertGrowaiConfigurationSchema, 
  updateGrowaiConfigurationSchema,
  insertGrowaiPromptSchema,
  updateGrowaiPromptSchema,
  insertGrowaiInteractionSchema
} from '../../shared/schema';
import { authenticateToken } from '../utils/auth';

// OpenAI API implementation
async function callOpenAIAPI(apiKey: string, model: string, userPrompt: string, systemPrompt?: string, maxTokens = 2000, temperature = 0.7) {
  const messages = [];
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  
  messages.push({ role: 'user', content: userPrompt });
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'gpt-4o',
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  return {
    content: data.choices[0].message.content,
    tokensUsed: data.usage?.total_tokens || null
  };
}

// Anthropic API implementation
async function callAnthropicAPI(apiKey: string, model: string, userPrompt: string, systemPrompt?: string, maxTokens = 2000, temperature = 0.7) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: model || 'claude-sonnet-4-20250514',
      max_tokens: maxTokens,
      temperature,
      system: systemPrompt || undefined,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  return {
    content: data.content[0].text,
    tokensUsed: data.usage?.output_tokens || null
  };
}

// Gemini API implementation
async function callGeminiAPI(apiKey: string, model: string, userPrompt: string, systemPrompt?: string, maxTokens = 2000, temperature = 0.7) {
  const prompt = systemPrompt ? `${systemPrompt}\n\n${userPrompt}` : userPrompt;
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model || 'gemini-2.5-flash'}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
      }
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  return {
    content: data.candidates[0].content.parts[0].text,
    tokensUsed: data.usageMetadata?.totalTokenCount || null
  };
}

const router = express.Router();
const storage = new Storage();

// Apply authentication to all routes
router.use(authenticateToken);

// =====================================
// GROWAI CONFIGURATION ROUTES
// =====================================

// Get all configurations
router.get('/configurations', async (req, res) => {
  try {
    const configurations = await storage.growaiConfigurations.getConfigurations();
    res.json(configurations);
  } catch (error) {
    console.error('Error fetching GrowAI configurations:', error);
    res.status(500).json({ error: 'Failed to fetch configurations' });
  }
});

// Get configuration by ID
router.get('/configurations/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const configuration = await storage.growaiConfigurations.getConfiguration(id);
    
    if (!configuration) {
      return res.status(404).json({ error: 'Configuration not found' });
    }
    
    res.json(configuration);
  } catch (error) {
    console.error('Error fetching GrowAI configuration:', error);
    res.status(500).json({ error: 'Failed to fetch configuration' });
  }
});

// Get default configuration
router.get('/configurations/default/active', async (req, res) => {
  try {
    const configuration = await storage.growaiConfigurations.getDefaultConfiguration();
    
    if (!configuration) {
      return res.status(404).json({ error: 'No default configuration found' });
    }
    
    res.json(configuration);
  } catch (error) {
    console.error('Error fetching default GrowAI configuration:', error);
    res.status(500).json({ error: 'Failed to fetch default configuration' });
  }
});

// Create configuration
router.post('/configurations', async (req, res) => {
  try {
    console.log('Received configuration data:', req.body);
    console.log('User ID:', req.user.id);
    
    const validatedData = insertGrowaiConfigurationSchema.parse({
      ...req.body,
      createdBy: req.user.id
    });
    
    console.log('Validated configuration data:', validatedData);
    
    const configuration = await storage.growaiConfigurations.createConfiguration(validatedData);
    res.status(201).json(configuration);
  } catch (error) {
    console.error('Error creating GrowAI configuration:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create configuration' });
  }
});

// Update configuration
router.put('/configurations/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateGrowaiConfigurationSchema.parse(req.body);
    
    const configuration = await storage.growaiConfigurations.updateConfiguration(id, validatedData);
    
    if (!configuration) {
      return res.status(404).json({ error: 'Configuration not found' });
    }
    
    res.json(configuration);
  } catch (error) {
    console.error('Error updating GrowAI configuration:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update configuration' });
  }
});

// Delete configuration
router.delete('/configurations/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.growaiConfigurations.deleteConfiguration(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting GrowAI configuration:', error);
    res.status(500).json({ error: 'Failed to delete configuration' });
  }
});

// Test configuration
router.post('/configurations/:id/test', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await storage.growaiConfigurations.testConfiguration(id);
    res.json(result);
  } catch (error) {
    console.error('Error testing GrowAI configuration:', error);
    res.status(500).json({ error: 'Failed to test configuration' });
  }
});

// =====================================
// GROWAI PROMPT ROUTES
// =====================================

// Get all prompts
router.get('/prompts', async (req, res) => {
  try {
    const { category } = req.query;
    const prompts = await storage.growaiPrompts.getPrompts(
      req.user.id, 
      category as string
    );
    res.json(prompts);
  } catch (error) {
    console.error('Error fetching GrowAI prompts:', error);
    res.status(500).json({ error: 'Failed to fetch prompts' });
  }
});

// Get prompt by ID
router.get('/prompts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const prompt = await storage.growaiPrompts.getPrompt(id);
    
    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    
    res.json(prompt);
  } catch (error) {
    console.error('Error fetching GrowAI prompt:', error);
    res.status(500).json({ error: 'Failed to fetch prompt' });
  }
});

// Create prompt
router.post('/prompts', async (req, res) => {
  try {
    const validatedData = insertGrowaiPromptSchema.parse({
      ...req.body,
      createdBy: req.user.id
    });
    
    const prompt = await storage.growaiPrompts.createPrompt(validatedData);
    res.status(201).json(prompt);
  } catch (error) {
    console.error('Error creating GrowAI prompt:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create prompt' });
  }
});

// Update prompt
router.put('/prompts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = updateGrowaiPromptSchema.parse(req.body);
    
    const prompt = await storage.growaiPrompts.updatePrompt(id, validatedData);
    
    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    
    res.json(prompt);
  } catch (error) {
    console.error('Error updating GrowAI prompt:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update prompt' });
  }
});

// Delete prompt
router.delete('/prompts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.growaiPrompts.deletePrompt(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting GrowAI prompt:', error);
    res.status(500).json({ error: 'Failed to delete prompt' });
  }
});

// Toggle prompt favorite
router.post('/prompts/:id/favorite', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { isFavorite } = req.body;
    
    await storage.growaiPrompts.toggleFavorite(id, isFavorite);
    res.status(204).send();
  } catch (error) {
    console.error('Error toggling GrowAI prompt favorite:', error);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});

// Get prompts by category stats
router.get('/prompts/stats/categories', async (req, res) => {
  try {
    const stats = await storage.growaiPrompts.getPromptsByCategory();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching prompt category stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// =====================================
// GROWAI INTERACTION ROUTES
// =====================================

// Get all interactions
router.get('/interactions', async (req, res) => {
  try {
    const { limit } = req.query;
    const interactions = await storage.growaiInteractions.getInteractions(
      req.user.id,
      limit ? parseInt(limit as string) : 50
    );
    res.json(interactions);
  } catch (error) {
    console.error('Error fetching GrowAI interactions:', error);
    res.status(500).json({ error: 'Failed to fetch interactions' });
  }
});

// Get interaction by ID
router.get('/interactions/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const interaction = await storage.growaiInteractions.getInteraction(id);
    
    if (!interaction) {
      return res.status(404).json({ error: 'Interaction not found' });
    }
    
    res.json(interaction);
  } catch (error) {
    console.error('Error fetching GrowAI interaction:', error);
    res.status(500).json({ error: 'Failed to fetch interaction' });
  }
});

// Create interaction (log AI interaction)
router.post('/interactions', async (req, res) => {
  try {
    console.log('Received interaction data:', req.body);
    
    // Get the configuration for the interaction
    const config = await storage.growaiConfigurations.getConfiguration(req.body.configurationId);
    if (!config) {
      return res.status(400).json({ error: 'Configuration not found' });
    }
    
    console.log('Using configuration:', { provider: config.provider, model: config.model });
    
    // Call the actual LLM API
    const startTime = Date.now();
    let aiResponse;
    let tokensUsed = null;
    
    try {
      const llmResponse = await callLLMAPI(config, req.body.userPrompt, req.body.systemPrompt);
      aiResponse = llmResponse.content;
      tokensUsed = llmResponse.tokensUsed;
    } catch (llmError) {
      console.error('LLM API error:', llmError);
      aiResponse = `I apologize, but I'm currently experiencing technical difficulties. The ${config.provider} service is not responding properly. Please try again later.`;
    }
    
    const responseTime = Date.now() - startTime;
    
    const interactionData = {
      ...req.body,
      createdBy: req.user.id,
      aiResponse,
      tokensUsed,
      responseTime
    };
    
    console.log('Processing interaction with data:', { ...interactionData, aiResponse: aiResponse.substring(0, 100) + '...' });
    
    const validatedData = insertGrowaiInteractionSchema.parse(interactionData);
    
    const interaction = await storage.growaiInteractions.createInteraction(validatedData);
    
    // Increment prompt usage if promptId is provided
    if (validatedData.promptId) {
      await storage.growaiPrompts.incrementUsage(validatedData.promptId);
    }
    
    console.log('Interaction created successfully with ID:', interaction.id);
    res.status(201).json({
      ...interaction,
      aiResponse
    });
  } catch (error) {
    console.error('Error creating GrowAI interaction:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Invalid data', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create interaction' });
  }
});

// LLM API integration function
async function callLLMAPI(config: any, userPrompt: string, systemPrompt?: string) {
  const { provider, apiKey, model, maxTokens, temperature } = config;
  
  switch (provider.toLowerCase()) {
    case 'perplexity':
      return await callPerplexityAPI(apiKey, model, userPrompt, systemPrompt, maxTokens, parseFloat(temperature));
    case 'openai':
      return await callOpenAIAPI(apiKey, model, userPrompt, systemPrompt, maxTokens, parseFloat(temperature));
    case 'anthropic':
      return await callAnthropicAPI(apiKey, model, userPrompt, systemPrompt, maxTokens, parseFloat(temperature));
    case 'gemini':
      return await callGeminiAPI(apiKey, model, userPrompt, systemPrompt, maxTokens, parseFloat(temperature));
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

// Perplexity API implementation
async function callPerplexityAPI(apiKey: string, model: string, userPrompt: string, systemPrompt?: string, maxTokens = 2000, temperature = 0.7) {
  const messages = [];
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  
  messages.push({ role: 'user', content: userPrompt });
  
  console.log('Calling Perplexity with:', {
    model: model || 'llama-3.1-sonar-small-128k-online',
    messagesCount: messages.length,
    temperature,
    maxTokens
  });
  
  const requestBody = {
    model: model && model !== 'llama-3.1-sonar-small-128k-online' ? model : 'sonar-pro',
    messages,
    max_tokens: maxTokens,
    temperature,
    top_p: 0.9,
    stream: false
  };
  
  console.log('Request body:', JSON.stringify(requestBody, null, 2));
  
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  console.log('Perplexity response status:', response.status, response.statusText);

  if (!response.ok) {
    const errorText = await response.text();
    console.log('Perplexity error response:', errorText);
    throw new Error(`Perplexity API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  console.log('Perplexity response data:', JSON.stringify(data, null, 2));
  
  return {
    content: data.choices[0].message.content,
    tokensUsed: data.usage?.total_tokens || null
  };
}

// Update interaction rating
router.put('/interactions/:id/rating', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { rating, feedback } = req.body;
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    const interaction = await storage.growaiInteractions.updateInteractionRating(id, rating, feedback);
    
    if (!interaction) {
      return res.status(404).json({ error: 'Interaction not found' });
    }
    
    res.json(interaction);
  } catch (error) {
    console.error('Error updating interaction rating:', error);
    res.status(500).json({ error: 'Failed to update rating' });
  }
});

// Get interaction stats
router.get('/interactions/stats/summary', async (req, res) => {
  try {
    const stats = await storage.growaiInteractions.getInteractionStats(req.user.id);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching interaction stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Generate AI insights (for lead analysis and other purposes)
router.post('/generate', async (req, res) => {
  try {
    console.log('Received generate request:', req.body);
    
    const { configurationId, prompt, systemPrompt, contextData } = req.body;
    
    // Get the configuration
    const config = await storage.growaiConfigurations.getConfiguration(configurationId);
    if (!config) {
      return res.status(400).json({ error: 'Configuration not found' });
    }
    
    console.log('Using configuration:', { provider: config.provider, model: config.model });
    
    // Call the LLM API
    const startTime = Date.now();
    let aiResponse;
    let tokensUsed = null;
    
    try {
      const llmResponse = await callLLMAPI(config, prompt, systemPrompt);
      aiResponse = llmResponse.content;
      tokensUsed = llmResponse.tokensUsed;
    } catch (llmError) {
      console.error('LLM API error:', llmError);
      return res.status(500).json({ 
        error: `AI service error: ${llmError.message}`,
        provider: config.provider 
      });
    }
    
    const responseTime = Date.now() - startTime;
    
    // Log this interaction in the database
    const interactionData = {
      configurationId,
      userPrompt: prompt,
      systemPrompt: systemPrompt || null,
      aiResponse,
      tokensUsed,
      responseTime,
      contextData: contextData || null,
      createdBy: req.user.id,
      promptId: null, // No specific prompt template used
      promptName: contextData?.leadName ? `Lead Analysis: ${contextData.leadName}` : 'AI Generation',
      promptCategory: 'lead_analysis'
    };
    
    try {
      const validatedData = insertGrowaiInteractionSchema.parse(interactionData);
      await storage.growaiInteractions.createInteraction(validatedData);
      console.log('Interaction logged successfully');
    } catch (logError) {
      console.error('Failed to log interaction:', logError);
      // Continue with response even if logging fails
    }
    
    res.json({
      response: aiResponse,
      tokensUsed,
      responseTime,
      provider: config.provider,
      model: config.model
    });
  } catch (error) {
    console.error('Error generating AI response:', error);
    res.status(500).json({ error: 'Failed to generate response' });
  }
});

// Delete interaction
router.delete('/interactions/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await storage.growaiInteractions.deleteInteraction(id);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting GrowAI interaction:', error);
    res.status(500).json({ error: 'Failed to delete interaction' });
  }
});

export default router;