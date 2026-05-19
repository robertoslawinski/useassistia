import { useState } from "react";

export const useAutomations = (initial = ["out_of_hours", "appointment_reminder", "follow_up"]) => {
  const [automations, setAutomations] = useState(initial);
  const toggleAutomation = (value) =>
    setAutomations((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  return { automations, toggleAutomation, setAutomations };
};
