import {
  createRequest,
  getRequests,
  notifyDonors,
} from "@/features/requests/api";
import { useApp } from "@/shared/AppContext";
import { Request } from "@/shared/models/types";
import { canGiveTo } from "@/shared/utils";
import { useState } from "react";

export function useRequestsViewModel() {
  const { user, requests, setRequests } = useApp();
  const [onlyMatching, setOnlyMatching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const shownRequests = onlyMatching
    ? requests.filter((r) => canGiveTo(user.bloodType, r.bloodType))
    : requests;

  async function loadRequests() {
    setLoading(true);
    setError("");
    try {
      const data = await getRequests();
      setRequests(data);
    } catch (e) {
      setError("Could not load requests. Check your internet and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function addRequest(request: Omit<Request, "id" | "requesterId">) {
    const saved = await createRequest({ ...request, requesterId: user.id });
    setRequests([saved, ...requests]);

    // the request is already saved, so if the notification fails we only log it
    try {
      await notifyDonors(saved);
    } catch (e) {
      console.warn("Could not send notification:", e);
    }
  }

  function getRequest(id: string) {
    return requests.find((r) => r.id === id);
  }

  return {
    user,
    shownRequests,
    onlyMatching,
    setOnlyMatching,
    loading,
    error,
    loadRequests,
    addRequest,
    getRequest,
  };
}
