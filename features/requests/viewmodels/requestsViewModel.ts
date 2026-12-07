import { useApp } from "@/shared/AppContext";
import { Request } from "@/shared/models/types";
import { canGiveTo } from "@/shared/utils";
import { useState } from "react";

export function useRequestsViewModel() {
  const { user, requests, setRequests } = useApp();
  const [onlyMatching, setOnlyMatching] = useState(true);

  const shownRequests = onlyMatching
    ? requests.filter((r) => canGiveTo(user.bloodType, r.bloodType))
    : requests;

  function addRequest(request: Request) {
    setRequests([request, ...requests]);
  }

  function getRequest(id: string) {
    return requests.find((r) => r.id === id);
  }

  return {
    user,
    shownRequests,
    onlyMatching,
    setOnlyMatching,
    addRequest,
    getRequest,
  };
}
