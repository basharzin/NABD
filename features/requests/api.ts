import { Request } from "@/shared/models/types";
import { supabase } from "@/shared/supabase";
import { getHospitalName } from '@/shared/utils';

// get all requests, newest first
export async function getRequests(): Promise<Request[]> {
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Request[];
}

// save a new request and return it with the id made by the database
export async function createRequest(
  request: Omit<Request, "id">,
): Promise<Request> {
  const { data, error } = await supabase
    .from("requests")
    .insert(request)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Request;
}

// add a notification so matching donors see the new request
export async function notifyDonors(request: Request) {
  const { error } = await supabase.from('notifications').insert({
    requestId: request.id,
    bloodType: request.bloodType,
    title: `${request.bloodType} needed at ${getHospitalName(request.hospitalId)}`,
    message: `${request.units} unit(s) needed${request.urgent ? ', urgent' : ''}.`,
  });
  if (error) throw new Error(error.message);
}

// how many units were already donated for each request: { requestId: units }
export async function getDonatedUnits(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("donations")
    .select("requestId, units")
    .not("requestId", "is", null)
    .eq("status", "Completed");
  if (error) throw new Error(error.message);

  const totals: Record<string, number> = {};
  for (const row of data) {
    totals[row.requestId] = (totals[row.requestId] ?? 0) + row.units;
  }
  return totals;
}
