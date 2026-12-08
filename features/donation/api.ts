import { Donation } from "@/shared/models/types";
import { supabase } from "@/shared/supabase";

// get the donations of one donor, newest first
export async function getMyDonations(userId: string): Promise<Donation[]> {
  const { data, error } = await supabase
    .from("donations")
    .select("*")
    .eq("donorId", userId)
    .order("date", { ascending: false });
  if (error) throw new Error(`Could not load donations: ${error.message}`);
  return data as Donation[];
}

// save a new appointment and return it with the id made by the database
export async function bookDonation(donation: Omit<Donation, "id">): Promise<Donation> {
  const { data, error } = await supabase
    .from("donations")
    .insert(donation)
    .select()
    .single();
  if (error) throw new Error(`Could not book the appointment: ${error.message}`);
  return data as Donation;
}
