import { DONATIONS, NOTIFICATIONS, REQUESTS } from "@/shared/models/data";
import {
  BloodType,
  Donation,
  Notification,
  Request,
  User,
} from "@/shared/models/types";
import { supabase } from "@/shared/supabase";
import { User as AuthUser, Session } from "@supabase/supabase-js";
import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";

type AppValue = {
  user: User;
  setUser: (user: User) => void;
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    bloodType: BloodType,
  ) => Promise<void>;
  logout: () => Promise<void>;
  requests: Request[];
  setRequests: (requests: Request[]) => void;
  donations: Donation[];
  setDonations: (donations: Donation[]) => void;
  notifications: Notification[];
  setNotifications: (notifications: Notification[]) => void;
};

const AppContext = createContext<AppValue | null>(null);

// used for a moment until the logged in user's profile is loaded
const EMPTY_USER: User = {
  id: "",
  name: "",
  email: "",
  phone: "",
  area: "",
  bloodType: "O+",
  lastDonation: "",
};

export function AppProvider({ children }: PropsWithChildren) {
  // so the other screens keep working before login is finished.
  const [user, setUser] = useState<User>(EMPTY_USER);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<Request[]>(REQUESTS);
  const [donations, setDonations] = useState<Donation[]>(DONATIONS);
  const [notifications, setNotifications] =
    useState<Notification[]>(NOTIFICATIONS);

  // get the logged in user's row from the profiles table (id = Auth id)
  async function loadProfile(authUser: AuthUser) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();
      if (error) throw new Error(error.message);

      if (data) {
        setUser({
          id: data.id,
          name: data.name,
          email: data.email,
          phone: data.phone ?? "",
          area: data.area ?? "",
          bloodType: data.bloodType,
          lastDonation: data.lastDonation ?? "",
        });
      } else {
        // logged in but no profile row yet: keep the real id and email
        setUser({
          ...EMPTY_USER,
          id: authUser.id,
          email: authUser.email ?? "",
        });
      }
    } catch (e) {
      console.warn("Could not load profile:", e);
      setUser({ ...EMPTY_USER, id: authUser.id, email: authUser.email ?? "" });
    }
  }

  async function login(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(error.message);
  }

  async function register(
    name: string,
    email: string,
    password: string,
    bloodType: BloodType,
  ) {
    // 1. create the account in Supabase Auth
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Could not create the account.");

    // 2. add the user's row in profiles, with the same id as the account
    const { error: profileError } = await supabase
      .from("profiles")
      .insert({ id: data.user.id, name, email, bloodType });
    if (profileError) throw new Error(profileError.message);

    // 3. load the new profile into the app
    await loadProfile(data.user);
  }

  async function logout() {
    const { error } = await supabase.auth.signOut(); // Sign out the user
    if (error) throw new Error(error.message);
  }

  useEffect(() => {
    // 1. when the app starts, check if a session is already saved
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSession(data.session);
        if (data.session) {
          await loadProfile(data.session.user);
        }
      })
      .catch((e) => console.warn("Could not check session:", e))
      .finally(() => setLoading(false));

    // 2. listen for log in / log out
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        // setTimeout: Supabase says not to call supabase inside this callback directly
        setTimeout(() => loadProfile(newSession.user), 0);
      } else {
        setUser(EMPTY_USER);
      }
    });

    // stop listening when the app closes
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        session,
        loading,
        requests,
        setRequests,
        donations,
        setDonations,
        notifications,
        setNotifications,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be inside AppProvider");
  return value;
}
