export const outOfHoursMessage = ({ profile }) => {
  if (profile?.language === "en") {
    return "Thanks for your message. We are outside working hours, but your request is saved and will be reviewed soon.";
  }
  return "Obrigado pela mensagem. Estamos fora do horário, mas seu pedido foi salvo e será analisado em breve.";
};

export const reminderMessage = ({ profile, appointment, minutes }) => {
  const when = minutes === 60 ? "1 hora" : "24 horas";
  if (profile?.language === "en") {
    return `Reminder: your appointment "${appointment.title}" is in ${minutes === 60 ? "1 hour" : "24 hours"}.`;
  }
  return `Lembrete: seu atendimento "${appointment.title}" será em ${when}.`;
};

export const followUpMessage = ({ profile }) => {
  if (profile?.language === "en") {
    return "Hi, just following up. Would you like to share any extra details for the professional to review?";
  }
  return "Olá, passando para acompanhar. Quer enviar mais algum detalhe para o profissional analisar?";
};
