import { logger } from "../utils/logger.js";

let client;

const getClient = async () => {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
};

const model = () => process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest";

const ptPrompt = ({ profile }) =>
  `Você é o assistente de ${profile?.name || "um profissional"}, profissional de ${profile?.profession || "serviços"}. Responda de forma educada, natural e curta. Seu papel é qualificar o cliente, coletar informações faltantes e ajudar o profissional a responder mais rápido. Nunca prometa valores, prazos, disponibilidade ou decisões que o profissional não aprovou.`;

const enPrompt = ({ profile }) =>
  `You are the assistant of ${profile?.name || "a professional"}, a ${profile?.profession || "service provider"}. Reply politely and naturally. Your job is to qualify the client, collect missing information, and help the professional respond faster. Never make promises the professional has not approved. Keep the answer short and suitable for WhatsApp.`;

const isSensitiveProfession = (profession = "") => {
  const text = profession.toLowerCase();
  return ["law", "advogado", "advogada", "lawyer", "psicologo", "psicóloga", "psychologist", "medical", "medico", "médico", "finance"].some((term) =>
    text.includes(term)
  );
};

export const generateAssistantReply = async ({ profile, client: lead, conversationHistory = [], incomingMessage }) => {
  const language = profile?.language === "en" ? "en" : "pt-BR";
  const system = language === "en" ? enPrompt({ profile }) : ptPrompt({ profile });
  const safety =
    "Do not give legal, medical, psychological, or financial advice. If the profession is regulated, collect context and say the professional will review.";

  try {
    const anthropic = await getClient();
    if (!anthropic) return fallbackReply(language);

    const response = await anthropic.messages.create({
      model: model(),
      max_tokens: 140,
      temperature: 0.4,
      system: `${system}\n${safety}`,
      messages: [
        {
          role: "user",
          content: [
            `Cliente: ${lead?.name || lead?.phone || "lead"}`,
            `Historico recente: ${conversationHistory.map((m) => `${m.direction}: ${m.content}`).join(" | ")}`,
            `Mensagem recebida: ${incomingMessage}`,
            isSensitiveProfession(profile?.profession) ? "Para esta profissão, apenas colete informações e diga que o profissional vai analisar." : "",
            "Responda no mesmo idioma da mensagem quando possível. Idealmente use menos de 160 caracteres."
          ].join("\n")
        }
      ]
    });

    return response.content?.[0]?.text?.trim() || fallbackReply(language);
  } catch (error) {
    logger.error("Erro Anthropic generateAssistantReply", { message: error.message });
    return fallbackReply(language);
  }
};

export const classifyClientIntent = async ({ message, profile }) => {
  try {
    const anthropic = await getClient();
    if (!anthropic) return heuristicIntent(message);

    const response = await anthropic.messages.create({
      model: model(),
      max_tokens: 40,
      temperature: 0,
      system: "Classify a WhatsApp lead as exactly one of: new, warm, hot. Hot means price, availability, booking, address/project details, or proposal request.",
      messages: [{ role: "user", content: `Profession: ${profile?.profession || ""}\nMessage: ${message}` }]
    });
    const text = response.content?.[0]?.text?.toLowerCase() || "new";
    if (text.includes("hot")) return "hot";
    if (text.includes("warm")) return "warm";
    return "new";
  } catch (error) {
    logger.error("Erro Anthropic classifyClientIntent", { message: error.message });
    return heuristicIntent(message);
  }
};

export const heuristicIntent = (message = "") => {
  const text = message.toLowerCase();
  const hotTerms = ["preço", "valor", "quanto", "disponibilidade", "agenda", "marcar", "proposta", "orçamento", "endereço", "address", "price", "book", "available", "proposal"];
  if (hotTerms.some((term) => text.includes(term))) return "hot";
  if (text.length > 20) return "warm";
  return "new";
};

const fallbackReply = (language) =>
  language === "en"
    ? "Thanks for your message. I’ll collect the details so the professional can review and reply soon."
    : "Obrigado pela mensagem. Vou coletar os detalhes para o profissional analisar e responder em breve.";
