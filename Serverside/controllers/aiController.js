// 

import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import AiChat from "../models/aichat.js";
import { trackActivity } from "../utils/analyticstracker.js";

dotenv.config();

// 📌 Start chat or continue with AI
export const chatWithAI = async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI provider is not configured (missing GEMINI_API_KEY)" });
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  try {
    const userId = req.user._id; // ✅ normalized to _id
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message must be a non-empty string" });
    }

    // Find or create chat history doc
    let chatDoc = await AiChat.findOne({ user: userId });
    if (!chatDoc) {
      chatDoc = new AiChat({ user: userId, messages: [] });
    }

    // Prepare formatted history for Gemini
    const formattedHistory = chatDoc.messages.map((msg) => ({
      role: msg.sender === "user" ? "user" : "model",
      parts: [{ text: msg.text }],
    }));

    // Use a single explicit model (configurable) for consistency
    const modelId = process.env.GEMINI_MODEL || "gemini-pro"; // text model widely supported
    const maxTokens = parseInt(process.env.GEMINI_MAX_OUTPUT_TOKENS || "1024", 10);
    const model = genAI.getGenerativeModel({
      model: modelId,
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.9 },
    });
    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(message);
    const response = await result.response;

    // Safely extract text from response. If empty, fallback to candidates/parts.
    let text = '';
    try {
      if (typeof response?.text === 'function') {
        text = response.text();
      }
    } catch (_) {
      // ignore
    }
    if (!text || !text.trim()) {
      const candidates = response?.candidates || [];
      const first = candidates[0];
      const parts = first?.content?.parts || [];
      const joined = parts
        .map((p) => (typeof p?.text === 'string' ? p.text : ''))
        .filter(Boolean)
        .join('\n')
        .trim();
      text = joined || '';
      if (!text) {
        const finishReason = first?.finishReason || response?.promptFeedback?.blockReason;
        const hint = finishReason ? ` (${finishReason})` : '';
        text = `The AI could not return a response${hint}. Please try again with a shorter or simpler prompt.`;
      }
    }

    // Formatting cleanup
    text = text
      .replace(/\*\*/g, "")
      .replace(/^\d+\.\s*/gm, "")
      .replace(/^-\s/gm, "• ")
      .replace(/^\*\s/gm, "• ")
      .replace(/([.!?])\s+/g, "$1\n")
      .replace(/^([A-Z][^•:]+:)/gm, "**$1**")
      .replace(/\n{2,}/g, "\n")
      .trim();

    // Save new messages
    chatDoc.messages.push({ sender: "user", text: message });
    chatDoc.messages.push({ sender: "ai", text });
    await chatDoc.save();

    // 🔥 Track AI chat usage
    await trackActivity(userId, "ai_chat", {
      action: "message",
      messageCount: chatDoc.messages.length,
      prompt: message.substring(0, 100),
    });

    return res.json({
      message: text,
      chatHistory: chatDoc.messages,
    });
  } catch (error) {
    try {
      console.error("Gemini API Error:", error);
      // Fallback: reply with a graceful message to avoid breaking the UI
      const userId = req.user?._id;
      const { message } = req.body || {};

      // Ensure we have a chat doc to append to
      let chatDoc = null;
      if (userId) {
        chatDoc = await AiChat.findOne({ user: userId });
        if (!chatDoc) chatDoc = new AiChat({ user: userId, messages: [] });
      }

      const fallbackText = "The AI service is temporarily unavailable. Please try again in a moment.";

      if (chatDoc) {
        if (message) chatDoc.messages.push({ sender: "user", text: message });
        chatDoc.messages.push({ sender: "ai", text: fallbackText });
        await chatDoc.save();
      }

      return res.json({
        message: fallbackText,
        chatHistory: chatDoc ? chatDoc.messages : [{ sender: "ai", text: fallbackText }],
      });
    } catch (innerErr) {
      console.error("AI fallback failed:", innerErr);
      return res.status(502).json({ error: "AI service unavailable" });
    }
  }
};

// 📌 Get chat history
export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    // Track viewing chat history
    await trackActivity(userId, "site_visit", {
      section: "ai_chat_history",
    });

    const chatDoc = await AiChat.findOne({ user: userId });
    if (!chatDoc) {
      return res.json({ messages: [] });
    }

    res.json({ messages: chatDoc.messages });
  } catch (err) {
    console.error("History fetch error:", err);
    res.status(500).json({ error: "Failed to fetch history" });
  }
};

// 📌 Clear chat history
export const clearChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const chatDoc = await AiChat.findOne({ user: userId });

    if (chatDoc) {
      // Track clearing history
      await trackActivity(userId, "ai_chat", {
        action: "clear_history",
        previousMessageCount: chatDoc.messages.length,
      });

      chatDoc.messages = [];
      await chatDoc.save();
    }

    res.json({ messages: [] });
  } catch (err) {
    console.error("Clear history error:", err);
    res.status(500).json({ error: "Failed to clear history" });
  }
};
