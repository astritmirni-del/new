import barber from "@/assets/biz-barber.jpg";
import salon from "@/assets/biz-salon.jpg";
import restaurant from "@/assets/biz-restaurant.jpg";
import dentist from "@/assets/biz-dentist.jpg";
import fitness from "@/assets/biz-fitness.jpg";
import hotel from "@/assets/biz-hotel.jpg";

export type Availability = "high" | "medium" | "low";

export type Business = {
  id: string;
  name: string;
  category: string;
  categorySlug: string;
  image: string;
  coverImage?: string;
  backgroundImage?: string;
  profileImage?: string;
  avatar?: string;
  gallery?: string[];
  images?: string[];
  photos?: string[];
  rating: number;
  reviews: number;
  distanceKm: number;
  city: string;
  address: string;
  priceLevel: 1 | 2 | 3;
  availability: Availability;
  badges: string[];
  vip?: boolean;
  featured?: boolean;
  description: string;
  services: { name: string; duration: number; price: number }[];
  hours: string;
};

export const categories = [
  { slug: "barber", name: "Berber", icon: "Scissors", color: "oklch(0.78 0.17 145)" },
  { slug: "salon", name: "Sallon", icon: "Sparkles", color: "oklch(0.72 0.18 35)" },
  { slug: "dentist", name: "Dentist", icon: "Stethoscope", color: "oklch(0.65 0.13 220)" },
  { slug: "clinic", name: "Klinikë", icon: "Heart", color: "oklch(0.65 0.18 15)" },
  { slug: "restaurant", name: "Restorant", icon: "UtensilsCrossed", color: "oklch(0.7 0.16 50)" },
  { slug: "hotel", name: "Hotel", icon: "BedDouble", color: "oklch(0.6 0.13 270)" },
  { slug: "fitness", name: "Palestër", icon: "Dumbbell", color: "oklch(0.55 0.18 25)" },
  { slug: "car", name: "Servis Auto", icon: "Car", color: "oklch(0.5 0.05 240)" },
  { slug: "phone", name: "Riparim Telefoni", icon: "Smartphone", color: "oklch(0.6 0.14 160)" },
  { slug: "tattoo", name: "Tatuazhe", icon: "Pen", color: "oklch(0.35 0.05 240)" },
  { slug: "photo", name: "Fotografi", icon: "Camera", color: "oklch(0.65 0.12 320)" },
  { slug: "vet", name: "Veteriner", icon: "PawPrint", color: "oklch(0.7 0.15 130)" },
  { slug: "cleaning", name: "Pastrim", icon: "Sparkle", color: "oklch(0.7 0.13 200)" },
  { slug: "lawyer", name: "Avokat", icon: "Scale", color: "oklch(0.45 0.05 260)" },
  { slug: "real-estate", name: "Pasuri të Patundshme", icon: "Building2", color: "oklch(0.55 0.1 50)" },
  { slug: "travel", name: "Udhëtime", icon: "Plane", color: "oklch(0.6 0.16 230)" },
];

export const businesses: Business[] = [
  {
    id: "b1",
    name: "Floktar Barber Studio",
    category: "Barber",
    categorySlug: "barber",
    image: barber,
    coverImage: barber,
    backgroundImage: barber,
    profileImage: salon,
    avatar: restaurant,
    gallery: [barber, salon],
    images: [barber, salon],
    photos: [barber, salon],
    rating: 4.9,
    reviews: 1284,
    distanceKm: 0.4,
    city: "Tirana",
    address: "Rr. Myslym Shyri 12",
    priceLevel: 2,
    availability: "medium",
    badges: ["Top Rated", "Fast Response"],
    featured: true,
    description: "Premium barbershop with master barbers, signature hot-towel shaves, and a relaxed lounge atmosphere.",
    services: [
      { name: "Classic Haircut", duration: 30, price: 1200 },
      { name: "Beard Trim", duration: 20, price: 700 },
      { name: "Haircut + Beard", duration: 50, price: 1700 },
      { name: "Hot Towel Shave", duration: 40, price: 1500 },
    ],
    hours: "Mon–Sat · 09:00 – 21:00",
  },
  {
    id: "b2",
    name: "Bella Beauty Lounge",
    category: "Salon",
    categorySlug: "salon",
    image: salon,
    coverImage: salon,
    backgroundImage: salon,
    profileImage: restaurant,
    avatar: dentist,
    gallery: [salon, restaurant],
    images: [salon, restaurant],
    photos: [salon, restaurant],
    rating: 4.8,
    reviews: 932,
    distanceKm: 1.2,
    city: "Tirana",
    address: "Blv. Dëshmorët e Kombit 7",
    priceLevel: 3,
    availability: "high",
    badges: ["Premium Partner", "VIP Trusted"],
    vip: true,
    featured: true,
    description: "Luxury beauty lounge offering hair, nails, lashes, and skincare with award-winning stylists.",
    services: [
      { name: "Hair Color", duration: 90, price: 4500 },
      { name: "Manicure", duration: 45, price: 1500 },
      { name: "Lash Extensions", duration: 75, price: 3800 },
      { name: "Facial Treatment", duration: 60, price: 3200 },
    ],
    hours: "Tue–Sun · 10:00 – 20:00",
  },
  {
    id: "b3",
    name: "Olive Garden Bistro",
    category: "Restaurant",
    categorySlug: "restaurant",
    image: restaurant,
    coverImage: restaurant,
    backgroundImage: restaurant,
    profileImage: fitness,
    avatar: hotel,
    gallery: [restaurant, dentist],
    images: [restaurant, dentist],
    photos: [restaurant, dentist],
    rating: 4.7,
    reviews: 2104,
    distanceKm: 2.1,
    city: "Tirana",
    address: "Rr. Pjetër Bogdani 22",
    priceLevel: 2,
    availability: "low",
    badges: ["Most Booked"],
    description: "Mediterranean bistro with seasonal menu, natural wines and a sun-drenched terrace.",
    services: [
      { name: "Table for 2", duration: 90, price: 0 },
      { name: "Table for 4", duration: 120, price: 0 },
      { name: "Private Dining", duration: 180, price: 5000 },
    ],
    hours: "Daily · 12:00 – 23:30",
  },
  {
    id: "b4",
    name: "Smile Dental Clinic",
    category: "Dentist",
    categorySlug: "dentist",
    image: dentist,
    coverImage: dentist,
    backgroundImage: dentist,
    profileImage: hotel,
    avatar: barber,
    gallery: [dentist, fitness],
    images: [dentist, fitness],
    photos: [dentist, fitness],
    rating: 4.9,
    reviews: 612,
    distanceKm: 3.4,
    city: "Tirana",
    address: "Rr. Kavajës 88",
    priceLevel: 3,
    availability: "medium",
    badges: ["Verified Business", "Top Rated"],
    description: "Modern dental clinic with digital scanning, cosmetic dentistry and child-friendly care.",
    services: [
      { name: "Consultation", duration: 30, price: 1500 },
      { name: "Teeth Cleaning", duration: 45, price: 4500 },
      { name: "Whitening", duration: 60, price: 12000 },
    ],
    hours: "Mon–Fri · 08:00 – 19:00",
  },
  {
    id: "b5",
    name: "Iron Forge Fitness",
    category: "Fitness",
    categorySlug: "fitness",
    image: fitness,
    coverImage: fitness,
    backgroundImage: fitness,
    profileImage: barber,
    avatar: salon,
    gallery: [fitness, hotel],
    images: [fitness, hotel],
    photos: [fitness, hotel],
    rating: 4.6,
    reviews: 487,
    distanceKm: 1.8,
    city: "Tirana",
    address: "Rr. Don Bosko 4",
    priceLevel: 2,
    availability: "high",
    badges: ["Most Booked"],
    description: "24/7 strength gym with personal coaching, recovery zone and group HIIT classes.",
    services: [
      { name: "Day Pass", duration: 120, price: 800 },
      { name: "Personal Training", duration: 60, price: 2500 },
      { name: "Group Class", duration: 45, price: 1000 },
    ],
    hours: "Open 24/7",
  },
  {
    id: "b6",
    name: "Zen Spa Wellness",
    category: "Wellness",
    categorySlug: "wellness",
    image: hotel,
    coverImage: hotel,
    backgroundImage: hotel,
    profileImage: restaurant,
    avatar: dentist,
    gallery: [hotel, barber],
    images: [hotel, barber],
    photos: [hotel, barber],
    rating: 4.9,
    reviews: 1567,
    distanceKm: 5.2,
    city: "Tirana",
    address: "Rr. Dervish 7",
    priceLevel: 3,
    availability: "medium",
    badges: ["Premium Partner", "VIP Trusted"],
    vip: true,
    featured: true,
    description: "Luxury wellness and spa center with massage therapy, facial rituals, and relaxation sessions.",
    services: [
      { name: "Massage Therapy", duration: 60, price: 3500 },
      { name: "Facial Ritual", duration: 45, price: 2800 },
      { name: "Spa Package", duration: 90, price: 5200 },
    ],
    hours: "Mon–Sun · 09:00 – 21:00",
  },
  {
    id: "b7",
    name: "Aurora Boutique Hotel",
    category: "Hotel",
    categorySlug: "hotel",
    image: hotel,
    coverImage: hotel,
    backgroundImage: hotel,
    profileImage: salon,
    avatar: fitness,
    gallery: [hotel, salon],
    images: [hotel, salon],
    photos: [hotel, salon],
    rating: 4.9,
    reviews: 1567,
    distanceKm: 5.2,
    city: "Tirana",
    address: "Sheshi Skënderbej",
    priceLevel: 3,
    availability: "medium",
    badges: ["Premium Partner", "VIP Trusted"],
    vip: true,
    featured: true,
    description: "Boutique 5-star hotel with rooftop bar, spa, and curated city experiences.",
    services: [
      { name: "Deluxe Room", duration: 1440, price: 15000 },
      { name: "Suite", duration: 1440, price: 28000 },
      { name: "Spa Day", duration: 180, price: 6500 },
    ],
    hours: "Reception 24/7",
  },
];

export { formatPrice } from "@/lib/currency";
