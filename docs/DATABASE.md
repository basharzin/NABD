# Nabd – Database guide (Supabase)

The database is ALREADY created. Do NOT run the SQL below again and do NOT create new tables.
It is here only so you (and any AI tool you use) know the exact table and column names.

## Setup on your machine

1. `git switch main` then `git pull` then `npm install`
2. Put the `.env.local` file (sent on the group) next to `package.json`. Never commit it.
3. `git fetch` then `git switch <your-branch>` (bashar-requests, karim-map, malek-donation or abdulmajid-profile)

## Who owns what

| Table | Owner | Notes |
|---|---|---|
| profiles | Abdulmajid | one row per user, `id` = the user id from login |
| hospitals | Karim | 5 rows already added (h1 to h5) |
| requests | Bashar | |
| donations | Malek | |
| notifications | Bashar writes, Abdulmajid reads | "read" is saved on the phone (AsyncStorage), not here |

## Tables (reference only, already created)

Column names are the same as the fields in `shared/models/types.ts`.
Columns with capital letters are written in quotes in SQL, but in JavaScript you write them normally (`hospitalId`).

```sql
create table profiles (
  id uuid primary key,
  name text not null,
  email text not null,
  phone text,
  area text,
  "bloodType" text not null,
  "lastDonation" date,
  latitude float8,
  longitude float8
);

create table hospitals (
  id text primary key,
  name text not null,
  area text,
  phone text,
  hours text,
  latitude float8,
  longitude float8,
  "hasBloodBank" boolean default true,
  "lowStock" text[] default '{}'
);

create table requests (
  id uuid primary key default gen_random_uuid(),
  "requesterId" uuid not null,
  "bloodType" text not null,
  units int not null check (units > 0),
  "hospitalId" text not null references hospitals(id),
  phone text not null,
  urgent boolean default false,
  note text default '',
  date date default current_date,
  created_at timestamptz default now()
);

create table donations (
  id uuid primary key default gen_random_uuid(),
  "donorId" uuid not null,
  "hospitalId" text not null references hospitals(id),
  date date not null,
  time text not null,
  status text default 'Booked'
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  "requestId" uuid references requests(id) on delete cascade,
  "bloodType" text,
  title text not null,
  message text not null,
  date date default current_date
);
```

Dates are strings like `"2026-12-07"`. `id` columns marked "auto" are made by the database: do not send an `id` when you insert.

## Rules

- Import the client only from `@/shared/supabase`. Never call `createClient` again.
- Get the current user from `useApp().user`. Use `user.id` for `requesterId` / `donorId`.
- Do not use `supabase.auth` anywhere. Only Bashar does login (in `AppContext`).
- Shared helpers `canGiveTo` and `getHospitalName` are in `@/shared/utils`.
- Put your Supabase calls in `features/<your-feature>/api.ts`, never inside a screen (Lab 5 style).
- Always check the error: `if (error) throw new Error(error.message);`
- In the ViewModel, wrap calls in `try / catch` and show a clear message to the user (this is part of the marks).
- Do not add, remove or rename columns or tables. Ask Bashar first.

## Example (copy this pattern)

`features/donation/api.ts`

```ts
import { supabase } from '@/shared/supabase';
import { Donation } from '@/shared/models/types';

export async function getMyDonations(userId: string): Promise<Donation[]> {
  const { data, error } = await supabase
    .from('donations')
    .select('*')
    .eq('donorId', userId)
    .order('date', { ascending: false });
  if (error) throw new Error(error.message);
  return data as Donation[];
}

export async function bookDonation(donation: Omit<Donation, 'id'>): Promise<Donation> {
  const { data, error } = await supabase
    .from('donations')
    .insert(donation)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Donation;
}
```

In the ViewModel:

```ts
const [loading, setLoading] = useState(false);
const [error, setError] = useState('');

async function loadDonations() {
  setLoading(true);
  setError('');
  try {
    const data = await getMyDonations(user.id);
    setDonations(data);
  } catch (e) {
    setError('Could not load your donations. Check your internet and try again.');
  } finally {
    setLoading(false);
  }
}
```

## If you use an AI tool

Give it this file and say: "Use only these tables and column names, follow these rules, keep the code simple (lab level: useState, useEffect, try/catch), and do not change files outside my feature folder."
