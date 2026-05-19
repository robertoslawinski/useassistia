import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

export const useClients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/clients")
      .then((data) => setClients(data.clients || []))
      .finally(() => setLoading(false));
  }, []);

  return useMemo(() => ({ clients, loading, setClients }), [clients, loading]);
};
