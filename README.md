# Nabd

Blood donation app. Mobile Application Development coursework (26CSCI38H).

Phase 1 (analysis, design, UI) is submitted. We are now working on **Phase 2: final implementation and testing**.

## How to run

```
npm install
npx expo start
```

Scan the QR code with Expo Go (SDK 58).

## Team

| Member | Part | Screens | Folder |
|---|---|---|---|
| Bashar (team lead) | Requests | Requests List, New Request, Request Details | features/requests/ |
| Karim | Map | Hospitals Map, Find Donors, Hospital Details | features/map/ |
| Malek | Donation | Can I Donate?, Book Appointment, My Donations | features/donation/ |
| Abdulmajid | Profile | Profile, Notifications, Settings | features/profile/ |

Bashar also set up the project and the shared code in shared/ (data types, sample data, AppContext, colours) and the navigation layouts in app/_layout.tsx and app/(tabs)/_layout.tsx.

## Folder structure (MVVM, organised by feature)

```
app/                 routes only (Expo Router), each file points to a screen
features/
  requests/          screens/, components/, viewmodels/
  map/               screens/, viewmodels/
  donation/          screens/, viewmodels/
  profile/           screens/, viewmodels/
shared/              code used by every feature (Model)
  models/            types.ts, data.ts
  AppContext.tsx     shared state
  supabase.ts        the Supabase client (only one for the whole app)
  utils.ts           canGiveTo, getHospitalName
  Colors.ts
```

- Model: shared/models/ (data types and sample data)
- ViewModel: features/*/viewmodels/ (state and logic for the screens)
- View: features/*/screens/ and features/*/components/ (the screens)

Expo Router needs every route to be inside app/, so each file there is one line, for example:

```ts
export { default } from '@/features/donation/screens/CanIDonateScreen';
```

## Database (Supabase)

See [docs/DATABASE.md](docs/DATABASE.md) for the tables, column names and rules.

To run the app you need a `.env.local` file next to `package.json` (ask Bashar, never commit it). `.env.example` shows the keys it needs.

## Phase 2 tasks

What the coursework asks for in Phase 2, and who does what. Most of these marks are **individual**, so each member must do them in their own screens.

| Requirement | Marks | What we use |
|---|---|---|
| Persistent data storage | 10 (individual) | Supabase (cloud) + AsyncStorage (on the phone) |
| Form validation | 3 (individual) | Clear message under the form when a field is empty or wrong |
| Exception handling | 3 (individual) | `try / catch` around every Supabase / location call, with a message for the user |
| Google API | 2.5 | Google Maps (`react-native-maps`) |
| Device feature | 2.5 | Location (`expo-location`), and sharing to WhatsApp (`Share`) |
| 3 unit tests + results report | 9 (group) | Jest (`jest-expo`), like Lab 7 |
| Architecture (MVVM, feature folders) | 5 | Already done. Keep Supabase calls in `api.ts`, logic in the ViewModel, UI in the screen |

### Bashar (team lead): Requests + login + shared code

- Supabase setup (`shared/supabase.ts`), shared types, `shared/utils.ts`: **done**
- Login and Register screens with validation (email format, password length): **done**
- **done:** login state in `shared/AppContext.tsx` (`signUp`, `signInWithPassword`, `onAuthStateChange`, `signOut`, like Lab 6). After this, `user.id` is the real id instead of the temporary one
- `features/requests/api.ts`: `getRequests`, `createRequest` (table `requests`)
- Validation + error messages in New Request (units, phone)
- When a request is posted, add a row in `notifications`
- Request Details: small map of the hospital (uses Karim's `HospitalMap`) and a "Get directions" button, plus "Share on WhatsApp"
- Jest setup and unit test for `canGiveTo`: **done**
- Replace the "dev open" policies in Supabase with real RLS policies
- Review and merge everyone's pull requests, put the final report together

### Karim: Map (Google Maps + Location)

- `features/map/api.ts`: `getHospitals` (table `hospitals`)
- Hospitals Map: real Google Map with a marker for each hospital
- `features/map/components/HospitalMap.tsx`: a small map component that Bashar also uses in Request Details
- Location with `expo-location`: ask for permission, get the user's position, work out the real distance to each hospital and sort by it
- Clear message when location permission is refused or location fails
- Hospital Details: "Directions" button that opens Google Maps
- Validation + errors in the search and in Find Donors
- Unit test for a function in `hospitalsViewModel.ts` (for example the distance or the filter)

### Malek: Donation

- `features/donation/api.ts`: `getMyDonations`, `bookDonation` (table `donations`, use `user.id` as `donorId`)
- My Donations: load from Supabase with loading and error states
- Book Appointment: validation (a blood bank, a day and a time must be chosen) and error message if saving fails
- Blood banks list from the `hospitals` table instead of the sample data
- Unit test for the 90-day rule (`daysSince` / `DAYS_BETWEEN_DONATIONS` in `donationViewModel.ts`)

### Abdulmajid: Profile

- `features/profile/api.ts`: `getProfile`, `updateProfile` (table `profiles`, the row id is `user.id`)
- Edit Profile: validation (name not empty, phone 11 digits starting with 01, blood type chosen) and error message if saving fails
- Settings saved on the phone with AsyncStorage (`setItem` / `getItem`, like Lab 6), so they stay after closing the app
- Notifications: load from the `notifications` table and show only the ones the user's blood type can give to (`canGiveTo`). Save which ones are read in AsyncStorage
- Unit test for a function in `profileViewModel.ts` (for example the unread count)

### Everyone

- Write your part of the final report: your storage, validation, error handling and your unit test result
- Rehearse the discussion: each member explains their screens, their `api.ts` and their test

## Unit tests

Jest is set up (`jest-expo`, like Lab 7). Run all tests with:

```
npm test
```

Put your test in a `__tests__` folder inside your own feature, with a name that ends in `.test.ts`, for example `features/donation/__tests__/donationViewModel.test.ts`.
Test a plain function from your ViewModel (not a screen). Copy the style of `shared/__tests__/utils.test.ts`:

```ts
import { canGiveTo } from '@/shared/utils';

describe('canGiveTo', () => {
  test('O- can give to every blood type', () => {
    expect(canGiveTo('O-', 'AB+')).toBe(true);
  });
});
```

Take a screenshot of the `npm test` result: it goes in the test results report.

## Order of work

1. **Now, without Supabase:** validation and error messages in your screens. Karim can start the map and location. Everyone can write their unit test.
2. **Now, with Supabase:** your `api.ts` and connecting your ViewModel. Read [docs/DATABASE.md](docs/DATABASE.md) first. Until login is ready, the app uses a temporary user (`USER` in `shared/models/data.ts`), so `user.id` already works.
3. **When Bashar's login is on main:** pull main into your branch. Nothing else changes for you, `user.id` becomes the real id.
4. **Before the deadline:** open your pull request, Bashar merges, we test everything together on the phones.

## Git workflow

The repository has only **main** and one branch per member. Each member always works on their own branch and merges into main through a pull request.

| Member | Branch | Part |
|---|---|---|
| Bashar | `bashar-requests` | Requests, login, shared code |
| Karim | `karim-map` | Map, Google Maps, location |
| Malek | `malek-donation` | Donation |
| Abdulmajid | `abdulmajid-profile` | Profile, settings, notifications |

First time, switch to your branch:

```
git fetch
git switch <your-branch>
```

Every time you start working, bring the latest main into your branch:

```
git pull origin main
```

When your work is ready:

```
npx tsc --noEmit
git add -A
git commit -m "Short description of what you did"
git push
```

Then open a pull request from your branch to main on GitHub. Bashar reviews and merges it. Keep using the same branch after the merge.

Rules:
- Only change files inside your own feature folder. If you need a change in `shared/` or `app/`, ask Bashar.
- Never commit `.env.local`.
- `npx tsc --noEmit` must show no errors before you push.
