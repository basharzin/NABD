import { Donation, Hospital } from "@/shared/models/types";
import { supabase } from "@/shared/supabase";

// get the donations of one donor, newest first
export async function getMyDonations(userId: string): Promise<Donation[]> {
  const { data, error } = await supabase
    .from("donations")
    .select("*")
    .eq("donorId", userId)
    .order("date", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Donation[];
}

// save a new appointment and return it with the id made by the database
export async function bookDonation(donation: Omit<Donation, "id">): Promise<Donation> {
  const { data, error } = await supabase
    .from("donations")
    .insert(donation)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Donation;
}

// the donor gave blood: mark the appointment as completed
export async function completeDonation(id: string): Promise<void> {
  const { error } = await supabase
    .from("donations")
    .update({ status: "Completed" })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

// save the date of the last donation in the donor's profile (starts the 90 days)
export async function saveLastDonation(userId: string, date: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ lastDonation: date })
    .eq("id", userId);
  if (error) throw new Error(error.message);
}

// the donor's appointment that is still booked (not donated yet), or null
export async function getActiveBooking(userId: string): Promise<Donation | null> {
  const { data, error } = await supabase
    .from("donations")
    .select("*")
    .eq("donorId", userId)
    .eq("status", "Booked")
    .limit(1);
  if (error) throw new Error(error.message);
  return data.length > 0 ? (data[0] as Donation) : null;
}

// the donor cancelled the appointment: delete it
export async function cancelDonation(id: string): Promise<void> {
  const { error } = await supabase.from("donations").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// the hospitals that have a blood bank, from the "hospitals" table
export async function getBloodBanks(): Promise<Hospital[]> {
  const { data, error } = await supabase.from("hospitals").select("*").eq("hasBloodBank", true).order("name");
  if (error) throw new Error(error.message);
  return data as Hospital[];
}
