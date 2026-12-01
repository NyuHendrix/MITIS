import { Sparkles } from 'lucide-react';
export default function SupportAssistantPage() {
  return <div className="agent-page"><div className="mitis-page-head"><div><p>Asistencia serena</p><h1>Asistente de soporte</h1></div></div><section className="breidy-chat-layout"><aside className="breidy-chat-aside"><img src="/src/img/chatBot.jpeg" alt="Breidy"/><h2>Breidy soporte</h2><p>Configuración y dudas operativas.</p></aside><div className="breidy-conversation"><div className="document-message document-message--breidy"><img src="/src/img/chatBot.jpeg" alt="Breidy"/><div><strong>Breidy</strong><p>¿En qué operación puedo acompañarte con calma?</p></div></div><label className="mitis-ask"><Sparkles size={15}/><input placeholder="Describe tu consulta…"/></label></div></section></div>;
}
