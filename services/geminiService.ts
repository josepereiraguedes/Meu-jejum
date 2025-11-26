import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getFastingAdvice = async (
  currentHours: number,
  feeling: string,
  userLevel: string
): Promise<string> => {
  if (!apiKey) return "Chave API não configurada. Continue firme!";

  try {
    const prompt = `
      Aja como um coach especialista em Jejum Intermitente e saúde metabólica.
      
      Contexto do Usuário:
      - Tempo de jejum atual: ${currentHours.toFixed(1)} horas.
      - Nível de experiência (Gamificação): "${userLevel}".
      - Sensação atual relatada: "${feeling}".
      
      Instrução:
      Dê um conselho motivacional curto, impactante e científico (máximo 2 frases) específico para a fase biológica que o corpo dele está agora.
      Use um tom encorajador. Se ele estiver no início, fale de disciplina. Se estiver em autofagia, fale dos benefícios de limpeza celular.
      
      IMPORTANTE: Responda em Português do Brasil (PT-BR).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Continue focado, você consegue!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Mantenha o foco nos seus objetivos. Respire fundo e beba água.";
  }
};