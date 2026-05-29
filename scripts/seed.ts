import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const ids = {
  superAdmin: "00000000-0000-0000-0000-000000000001",
  owner: "00000000-0000-0000-0000-000000000002",
  staff: "00000000-0000-0000-0000-000000000003",
  customer: "00000000-0000-0000-0000-000000000004",
  moderator: "00000000-0000-0000-0000-000000000005",
  branch: "00000000-0000-0000-0000-000000000102",
  service: "00000000-0000-0000-0000-000000000103",
  booking: "00000000-0000-0000-0000-000000000104",
  review: "00000000-0000-0000-0000-000000000105",
  conversation: "00000000-0000-0000-0000-000000000106",
  message: "00000000-0000-0000-0000-000000000107",
};

const demoOwners = [
  { id: "00000000-0000-0000-0000-000000000020", email: "owner1@upio.test", full_name: "Mira Hoxha", phone: "+38970123470", roles: ["business_owner"] },
  { id: "00000000-0000-0000-0000-000000000021", email: "owner2@upio.test", full_name: "Bardhyl Ramadani", phone: "+38970123471", roles: ["business_owner"] },
  { id: "00000000-0000-0000-0000-000000000022", email: "owner3@upio.test", full_name: "Elira Dauti", phone: "+38970123472", roles: ["business_owner"] },
  { id: "00000000-0000-0000-0000-000000000023", email: "owner4@upio.test", full_name: "Luan Krasniqi", phone: "+38970123473", roles: ["business_owner"] },
  { id: "00000000-0000-0000-0000-000000000024", email: "owner5@upio.test", full_name: "Ana Marku", phone: "+38970123474", roles: ["business_owner"] },
  { id: "00000000-0000-0000-0000-000000000025", email: "owner6@upio.test", full_name: "Kristian Pejcinovski", phone: "+38970123475", roles: ["business_owner"] },
];

const demoUsers = [
  {
    id: ids.superAdmin,
    email: "admin@upio.test",
    password: "AdminDemo123!",
    full_name: "Super Admin",
    phone: "+38970123456",
    roles: ["admin"],
  },
  {
    id: ids.owner,
    email: "owner@upio.test",
    password: "OwnerDemo123!",
    full_name: "Biznes Menaxher",
    phone: "+38970123457",
    roles: ["business_owner"],
  },
  {
    id: ids.staff,
    email: "staff@upio.test",
    password: "StaffDemo123!",
    full_name: "Stafi i Biznesit",
    phone: "+38970123458",
    roles: ["business_staff"],
  },
  {
    id: ids.customer,
    email: "customer@upio.test",
    password: "CustomerDemo123!",
    full_name: "Klient Demo",
    phone: "+38970123459",
    roles: ["user"],
  },
  {
    id: ids.moderator,
    email: "moderator@upio.test",
    password: "ModeratorDemo123!",
    full_name: "Moderator Platforme",
    phone: "+38970123461",
    roles: ["moderator"],
  },
  ...demoOwners.map((owner) => ({
    id: owner.id,
    email: owner.email,
    password: `${owner.full_name.split(" ")[0]}Demo123!`,
    full_name: owner.full_name,
    phone: owner.phone,
    roles: owner.roles,
  })),
];

async function ensureAuthUser(user: typeof demoUsers[number]) {
  const { data: existing, error: lookupError } = await supabase.auth.admin.getUserByEmail(user.email as string);
  if (lookupError && lookupError.message !== "User not found") {
    throw lookupError;
  }
  if (existing?.user) {
    return existing.user;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    id: user.id,
    email: user.email,
    password: user.password,
    email_confirm: true,
    user_metadata: {
      full_name: user.full_name,
      phone: user.phone,
    },
  });

  if (error) {
    throw error;
  }

  return (data as any)?.user ?? null;
}

async function run() {
  console.log("Seed demo data...");

  for (const user of demoUsers) {
    const authUser = await ensureAuthUser(user);
    if (!authUser) {
      throw new Error(`Failed to create or find auth user ${user.email}`);
    }
    console.log(`✔ Auth user ready: ${user.email}`);
  }

  const profiles = demoUsers.map((user) => ({
    id: user.id,
    full_name: user.full_name,
    phone: user.phone,
    avatar_url: `https://api.dicebear.com/6.x/initials/svg?seed=${encodeURIComponent(user.full_name)}`,
    language: "sq",
  }));
  await supabase.from("profiles").upsert(profiles, { onConflict: "id" });

  const roles = demoUsers.flatMap((user) => user.roles.map((role) => ({ user_id: user.id, role })));
  await supabase.from("user_roles").upsert(roles, { onConflict: ["user_id", "role"] });

  const demoBusinesses = [
    { id: "00000000-0000-0000-0000-000000000201", owner_id: demoOwners[0].id, name: "Glow Beauty Studio", category: "Makeup / Beauty Salon", city: "Tirana", address: "Rruga e Pazarit 12", phone: "+355691000201", email: "glow@upio.test", description: "Studio moderne për makeup, styling dhe trajtime estetike me rezervim të menjëhershëm.", cover_url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: true, rating: 4.8, reviews_count: 18, verified: true, verified_tier: "blue", badges: ["verified_blue"], verification: "blue_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000202", owner_id: demoOwners[1].id, name: "Iron Fit Gym", category: "Fitness / Gym", city: "Prishtinë", address: "Bulevardi i Lirisë 44", phone: "+383491000202", email: "ironfit@upio.test", description: "Qendër fitnesi me seanca grupore, personal training dhe rezervime online për çdo ditë.", cover_url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: true, rating: 4.9, reviews_count: 24, verified: true, verified_tier: "gold", badges: ["verified_gold"], verification: "gold_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000203", owner_id: demoOwners[2].id, name: "Trattoria Roma", category: "Restaurant", city: "Tiranë", address: "Rruga 21 Dhjetori 10", phone: "+355691000203", email: "roma@upio.test", description: "Restorant italian me vakte të freskëta, ambiente elegante dhe rezervime të lehta për dark.", cover_url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: false, rating: 4.6, reviews_count: 12, verified: false, verified_tier: null, badges: [], verification: "no_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000204", owner_id: demoOwners[3].id, name: "Zen Spa Wellness", category: "Wellness / Spa", city: "Prishtinë", address: "Rruga e Kopshtit 7", phone: "+383491000204", email: "zen@upio.test", description: "Spa premium me masazhe, terapi dhe paketat e fundjavës për relaksim të plotë.", cover_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: true, rating: 4.8, reviews_count: 16, verified: true, verified_tier: "gold", badges: ["verified_gold"], verification: "gold_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000205", owner_id: demoOwners[4].id, name: "Urban Coffee", category: "Cafe", city: "Shkup", address: "Bulevardi Partizanski 19", phone: "+389701000205", email: "urban@upio.test", description: "Kafe me kafë të freskët, ëmbëlsira dhe hapësirë të rehatshme për takime dhe rezervime të shpejta.", cover_url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: false, rating: 4.5, reviews_count: 10, verified: true, verified_tier: "blue", badges: ["verified_blue"], verification: "blue_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000206", owner_id: demoOwners[5].id, name: "Elite Barber Shop", category: "Barber / Beauty", city: "Durrës", address: "Rruga Marina 33", phone: "+355691000206", email: "elitebarber@upio.test", description: "Barber shop premium me stilime, beard care dhe rezervime online për klientët e ditës.", cover_url: "https://images.unsplash.com/photo-1512867740800-11dd7b0d7b39?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1512867740800-11dd7b0d7b39?auto=format&fit=crop&w=400&q=80", status: "approved", reservation_enabled: true, is_vip: false, rating: 4.7, reviews_count: 14, verified: false, verified_tier: null, badges: [], verification: "no_badge", created_at: new Date().toISOString() },
    { id: "00000000-0000-0000-0000-000000000207", owner_id: demoOwners[0].id, name: "Smile Dental Clinic", category: "Clinic", city: "Tiranë", address: "Sheshi Skënderbej 9", phone: "+355691000207", email: "smile@upio.test", description: "Klinikë dentare moderne me konsultime, analiza dhe rezervime të lehta për pacientët e përditshëm.", cover_url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80", logo_url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80", status: "pending", reservation_enabled: true, is_vip: false, rating: 4.4, reviews_count: 8, verified: false, verified_tier: null, badges: [], verification: "pending_verification", created_at: new Date().toISOString() },
  ];

  await supabase.from("businesses").upsert(demoBusinesses.map((business) => ({
    ...business,
    slug: business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    cover_url: business.cover_url,
    logo_url: business.logo_url,
    profileImage: business.logo_url,
    coverImage: business.cover_url,
    rating: business.rating,
    reviews_count: business.reviews_count,
    is_on_holiday: false,
    instant_approval: true,
    loyalty_enabled: false,
    loyalty_rate: 0,
    cancellation_window_hours: 24,
    verified: Boolean(business.verified),
    verified_tier: business.verified_tier ?? null,
    badges: business.badges ?? [],
    verification: business.verification ?? (business.verified_tier ? (business.verified_tier === "gold" ? "gold_badge" : "blue_badge") : "no_badge"),
    reservation_enabled: true,
    amenities: {},
    opening_hours: {},
    gallery_urls: [business.cover_url],
  })), { onConflict: "id" });

  await supabase.from("branches").upsert({
    id: ids.branch,
    business_id: demoBusinesses[0].id,
    name: "GlamUp Salon - Qendër",
    address: "Rruga e Artë 15, Shkup",
    city: "Skopje",
    phone: "+38970123460",
    is_main: true,
  }, { onConflict: "id" });

  await supabase.from("services").upsert({
    id: ids.service,
    business_id: demoBusinesses[0].id,
    name: "Frizura VIP",
    description: "Për një stil të veçantë me ngjyrosje dhe stilim profesional.",
    duration_minutes: 90,
    price: 2500,
    is_active: true,
  }, { onConflict: "id" });

  await supabase.from("staff").upsert({
    id: ids.staff,
    business_id: demoBusinesses[0].id,
    full_name: "Arta Shehu",
    role: "stylist",
    avatar_url: "https://api.dicebear.com/6.x/fun-emoji/svg?seed=Arta",
    rating: 4.8,
    is_active: true,
  }, { onConflict: "id" });

  const bookingDate = new Date();
  bookingDate.setDate(bookingDate.getDate() + 1);
  const bookingIso = bookingDate.toISOString().slice(0, 10);

  await supabase.from("bookings").upsert([
    {
      id: ids.booking,
      user_id: ids.customer,
      business_id: demoBusinesses[0].id,
      service_id: ids.service,
      booking_date: bookingIso,
      booking_time: "14:00",
      status: "approved",
      notes: "Dua stilim të ri për event.",
      total_price: 2500,
    },
    {
      id: crypto.randomUUID(),
      user_id: ids.customer,
      business_id: demoBusinesses[1].id,
      service_id: ids.service,
      booking_date: bookingIso,
      booking_time: "18:30",
      status: "pending",
      notes: "Rezervim për dark të hershëm.",
      total_price: 1800,
    },
    {
      id: crypto.randomUUID(),
      user_id: ids.owner,
      business_id: demoBusinesses[2].id,
      service_id: ids.service,
      booking_date: bookingIso,
      booking_time: "20:00",
      status: "approved",
      notes: "Seancë fitnesi.",
      total_price: 3200,
    },
  ], { onConflict: "id" });

  await supabase.from("reviews").upsert({
    id: ids.review,
    user_id: ids.customer,
    business_id: demoBusinesses[0].id,
    rating: 5,
    comment: "Shërbim perfekt dhe staf profesional. Do kthehem përsëri!",
  }, { onConflict: ["user_id", "business_id"] });

  await supabase.from("conversations").upsert({
    id: ids.conversation,
    business_id: demoBusinesses[0].id,
    customer_id: ids.customer,
    last_message_at: new Date().toISOString(),
  }, { onConflict: ["business_id", "customer_id"] });

  await supabase.from("messages").upsert({
    id: ids.message,
    conversation_id: ids.conversation,
    sender_id: ids.customer,
    content: "Përshëndetje, a mund të konfirmoni orarin tim të nesërm?",
    read_at: null,
  }, { onConflict: "id" });

  console.log(`✅ Seeded ${demoBusinesses.length} demo businesses + sample reservations in the centralized database.`);
  console.log("Login të gatshëm:");
  console.log(" - Super Admin: admin@upio.test / AdminDemo123!");
  console.log(" - Owner: owner@upio.test / OwnerDemo123!");
  console.log(" - Staff: staff@upio.test / StaffDemo123!");
  console.log(" - Customer: customer@upio.test / CustomerDemo123!");
  console.log(" - Moderator: moderator@upio.test / ModeratorDemo123!");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
