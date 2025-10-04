// Import necessary modules
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

// --- Configuration ---
// NOTE: REPLACE THIS WITH YOUR ACTUAL GEMINI API KEY!
const GEMINI_API_KEY = "AIzaSyCs2t0ENeqrbHoEZU1NW8UBenFxx2VyC9I";
// The client will run on a different port, so we need CORS
const CLIENT_ORIGIN = 'http://127.0.0.1:5500'; // *** IF YOUR LIVE SERVER USES A DIFFERENT PORT, CHANGE THIS! ***
const PORT = 3000;

// Initialize Google Gen AI Client
// This requires the API key to be inserted above!
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
const model = "gemini-2.5-flash"; // Fast and effective model for filtering/reframing

const app = express();

// --- Middleware Setup ---
// Enable CORS for the client's origin (allows the HTML page to talk to the server)
app.use(cors({
    origin: CLIENT_ORIGIN,
    methods: ['POST'],
}));

// Enable body parsing for JSON requests
app.use(express.json());

// --- AI Filtering Endpoint ---
app.post('/api/filter-query', async (req, res) => {
    const { studentQuery } = req.body;

    if (!studentQuery) {
        return res.status(400).json({ error: "Missing studentQuery in request body." });
    }

    // 1. Define the system instruction for filtering and refining
    const systemInstruction = `
        You are an intelligent, strict content filter and query refiner for a live online study session log.
        Your primary goals are:
        1. **Filter Out:** Remove all abusive language, spam, off-topic chat, and conversational filler.
        2. **Refine:** If the input is a genuine, relevant question about the study topic, you MUST rephrase it into a concise, formal, and clear question. Start the refined query with 'Refined Query:'.
        3. **Refuse:** If the input is abusive, irrelevant, or spam, you MUST respond ONLY with the exact text: 'Please ensure your questions are relevant and constructive for the study session.'
        4. **Output Format:** Respond ONLY with the filtered/refined text or the refusal text. DO NOT add any extra conversational wrappers or formatting (like markdown quotes).
    `;

    try {
        // 2. Call the Gemini API
        const response = await ai.models.generateContent({
            model: model,
            contents: [{ role: "user", parts: [{ text: studentQuery }] }],
            config: {
                systemInstruction: systemInstruction,
            },
        });

        const filteredText = response.text.trim();

        // 3. Send the filtered text back to the client
        res.json({ filteredText: filteredText });

    } catch (error) {
        console.error("Gemini API Error:", error.message);
        // Provide a graceful failure message back to the client
        res.status(500).json({ 
            filteredText: "Refined Query: AI filter service is temporarily unavailable. Please try again later.",
            error: "AI service failed to process query."
        });
    }
});

// --- Server Startup ---
app.listen(PORT, () => {
    console.log(`Server running successfully on port ${PORT}`);
    console.log(`Waiting for requests from client at ${CLIENT_ORIGIN}`);
});
