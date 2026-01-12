
import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'dummy_key', // Fallback to avoid crash if env missing
});

export async function parseInvoicePrompt(prompt: string) {
    // 1. Try Regex Fallback (Fast & Free for Demo)
    const regexResult = parseRegex(prompt);
    if (regexResult) return regexResult;

    // 2. Try OpenAI (If API Key exists & not dummy)
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-')) {
        try {
            const completion = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: "You are an invoice parsing assistant. Extract JSON: { payer (address), amount, token, mode (ESCROW|PAY_NOW|ALLOWANCE), description, trigger: { type, id } }." },
                    { role: "user", content: prompt }
                ],
                model: "gpt-3.5-turbo",
            });
            const content = completion.choices[0].message.content;
            if (content) return JSON.parse(content);
        } catch (e) {
            console.error("OpenAI Parse Failed:", e);
        }
    }

    return null;
}

function parseRegex(text: string) {
    const lower = text.toLowerCase();

    // Detect Mode
    let mode = 'PAY_NOW';
    if (lower.includes('escrow')) mode = 'ESCROW';
    if (lower.includes('recurring') || lower.includes('allowance')) mode = 'ALLOWANCE';

    // Detect Amount
    const amountMatch = text.match(/([\d\.]+)\s*(USDC|ETH|MNEE|DAI)?/i);
    const amount = amountMatch ? amountMatch[1] : null;
    const token = amountMatch && amountMatch[2] ? amountMatch[2].toUpperCase() : 'MNEE';

    // Detect Payer (Address)
    const payerMatch = text.match(/0x[a-fA-F0-9]{40}/);
    const payer = payerMatch ? payerMatch[0] : null;

    // Detect Trigger (Jira)
    let trigger = null;
    const jiraMatch = text.match(/(scrum-\d+|issue-[a-z]+-\d+)/i); // e.g. SCRUM-5
    if (jiraMatch && mode === 'ESCROW') {
        trigger = {
            type: 'jira',
            id: jiraMatch[0].toUpperCase()
        };
    }

    // Detect Description
    // Simple logic: Use the whole text if not too parsed, or just a generic one
    const description = text;

    if (amount) {
        return {
            payer,
            amount,
            token,
            mode,
            description,
            items: [{ description, quantity: 1, rate: amount }],
            trigger
        };
    }

    return null;
}
