-- UPIO Demo Business Seeding Script
-- Run this directly in Supabase SQL Editor to populate demo businesses
-- Copy and paste the entire script, then execute it

-- Step 1: Clear existing data (optional - comment out if you want to keep existing businesses)
-- DELETE FROM bookings;
-- DELETE FROM services;
-- DELETE FROM businesses;
-- DELETE FROM app_categories;

-- Step 2: Insert Demo Businesses
INSERT INTO businesses (
  id, owner_id, name, category, city, address, phone, email, description,
  slug, status, cover_url, logo_url, gallery_urls, opening_hours, amenities,
  loyalty_enabled, loyalty_rate, cancellation_window_hours, instant_approval,
  is_on_holiday, verified, verified_tier, trust_score, badges, is_vip,
  rating, reviews_count, created_at, updated_at
) VALUES
('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000020', 'Glow Beauty Studio', 'Makeup / Beauty', 'Tirana', 'Rr. Dëshmorët e Kombit 12', '+355691000201', 'glow@upio.test', 'Studio moderne për makeup, styling dhe trajtime estetike me rezervim të menjëhershëm.', 'glow-beauty-studio', 'approved', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1487412912498-0447578fcca8?auto=format&fit=crop&w=900&q=80"]', '{"monday":"09:00-19:00","tuesday":"09:00-19:00","wednesday":"09:00-19:00","thursday":"09:00-19:00","friday":"09:00-20:00","saturday":"10:00-18:00","sunday":"Closed"}', '{}', false, 0, 24, true, false, true, 'blue', 0, '["verified_blue"]', true, 4.8, 18, NOW(), NOW()),

('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000021', 'Iron Fit Gym', 'Fitness', 'Prishtina', 'Bulevardi i Lirisë 44', '+383491000202', 'ironfit@upio.test', 'Qendër fitnesi me seanca grupore, personal training dhe rezervime online për çdo ditë.', 'iron-fit-gym', 'approved', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80"]', '{"monday":"05:00-23:00","tuesday":"05:00-23:00","wednesday":"05:00-23:00","thursday":"05:00-23:00","friday":"05:00-23:00","saturday":"07:00-21:00","sunday":"08:00-20:00"}', '{}', false, 0, 24, true, false, true, 'gold', 0, '["verified_gold"]', true, 4.9, 24, NOW(), NOW()),

('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000022', 'Trattoria Roma', 'Restaurant', 'Tiranë', 'Rruga 21 Dhjetori 10', '+355691000203', 'roma@upio.test', 'Restorant italian me vakte të freskëta, ambiente elegante dhe rezervime të shpejta për dark.', 'trattoria-roma', 'approved', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=80"]', '{"monday":"12:00-23:30","tuesday":"12:00-23:30","wednesday":"12:00-23:30","thursday":"12:00-23:30","friday":"12:00-23:30","saturday":"12:00-23:30","sunday":"12:00-23:30"}', '{}', false, 0, 24, true, false, false, null, 0, '[]', false, 4.6, 12, NOW(), NOW()),

('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000023', 'Zen Spa Wellness', 'Spa / Wellness', 'Prishtina', 'Rruga e Kopshtit 7', '+383491000204', 'zen@upio.test', 'Spa premium me masazhe, terapi dhe paketat e fundjavës për relaksim të plotë.', 'zen-spa-wellness', 'approved', 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=900&q=80"]', '{"monday":"09:00-21:00","tuesday":"09:00-21:00","wednesday":"09:00-21:00","thursday":"09:00-21:00","friday":"09:00-21:00","saturday":"10:00-20:00","sunday":"10:00-18:00"}', '{}', false, 0, 24, true, false, true, 'gold', 0, '["verified_gold"]', true, 4.8, 16, NOW(), NOW()),

('00000000-0000-0000-0000-000000000205', '00000000-0000-0000-0000-000000000024', 'Urban Coffee', 'Cafe', 'Skopje', 'Bulevardi Partizanski 19', '+389701000205', 'urban@upio.test', 'Kafe me kafë të freskët, ëmbëlsira dhe hapësirë të rehatshme për takime dhe rezervime të shpejta.', 'urban-coffee', 'approved', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80"]', '{"monday":"07:00-19:00","tuesday":"07:00-19:00","wednesday":"07:00-19:00","thursday":"07:00-19:00","friday":"07:00-20:00","saturday":"08:00-20:00","sunday":"08:00-17:00"}', '{}', false, 0, 24, true, false, true, 'blue', 0, '["verified_blue"]', false, 4.5, 10, NOW(), NOW()),

('00000000-0000-0000-0000-000000000206', '00000000-0000-0000-0000-000000000025', 'Elite Barber Shop', 'Barber', 'Durrës', 'Rruga Marina 33', '+355691000206', 'elitebarber@upio.test', 'Barber shop premium me stilime, beard care dhe rezervime online për klientët e ditës.', 'elite-barber-shop', 'approved', 'https://images.unsplash.com/photo-1512867740800-11dd7b0d7b39?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1512867740800-11dd7b0d7b39?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1511521458612-84f8ec70a3f5?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80"]', '{"monday":"09:00-20:00","tuesday":"09:00-20:00","wednesday":"09:00-20:00","thursday":"09:00-20:00","friday":"09:00-20:00","saturday":"09:00-18:00","sunday":"Closed"}', '{}', false, 0, 24, true, false, false, null, 0, '[]', false, 4.7, 14, NOW(), NOW()),

('00000000-0000-0000-0000-000000000207', '00000000-0000-0000-0000-000000000020', 'Smile Dental Clinic', 'Clinic', 'Tiranë', 'Sheshi Skënderbej 9', '+355691000207', 'smile@upio.test', 'Klinikë dentare moderne me konsultime, analiza dhe rezervime të lehta për pacientët e përditshëm.', 'smile-dental-clinic', 'approved', 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=900&q=80"]', '{"monday":"08:00-19:00","tuesday":"08:00-19:00","wednesday":"08:00-19:00","thursday":"08:00-19:00","friday":"08:00-18:00","saturday":"09:00-13:00","sunday":"Closed"}', '{}', false, 0, 24, true, false, true, 'blue', 0, '["verified_blue"]', false, 4.4, 8, NOW(), NOW()),

('00000000-0000-0000-0000-000000000208', '00000000-0000-0000-0000-000000000020', 'Royal Hotel & Spa', 'Hotel', 'Tirana', 'Sheshi Skënderbej 14', '+355691000208', 'royal@upio.test', 'Hotel boutique me spa, rooftop dhe rezervime të lehta për mysafirë dhe paketa relaksimi.', 'royal-hotel-spa', 'approved', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80', '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80","https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=900&q=80"]', '{"monday":"00:00-23:59","tuesday":"00:00-23:59","wednesday":"00:00-23:59","thursday":"00:00-23:59","friday":"00:00-23:59","saturday":"00:00-23:59","sunday":"00:00-23:59"}', '{}', false, 0, 24, true, false, true, 'gold', 0, '["verified_gold"]', true, 4.9, 20, NOW(), NOW());

-- Step 3: Insert Categories
INSERT INTO app_categories (slug, name_sq, name_en, icon, color, sort_order, is_active) VALUES
('makeup-beauty', 'Makeup / Beauty', 'Makeup / Beauty', 'Sparkles', '#8b5cf6', 1, true),
('fitness', 'Fitness', 'Fitness', 'Store', '#0ea5e9', 2, true),
('restaurant', 'Restaurant', 'Restaurant', 'Sparkles', '#8b5cf6', 3, true),
('spa-wellness', 'Spa / Wellness', 'Spa / Wellness', 'Store', '#0ea5e9', 4, true),
('cafe', 'Cafe', 'Cafe', 'Sparkles', '#8b5cf6', 5, true),
('barber', 'Barber', 'Barber', 'Store', '#0ea5e9', 6, true),
('clinic', 'Clinic', 'Clinic', 'Sparkles', '#8b5cf6', 7, true),
('hotel', 'Hotel', 'Hotel', 'Store', '#0ea5e9', 8, true);

-- Step 4: Insert Services for each business
INSERT INTO services (id, business_id, name, description, duration_minutes, price, is_active, created_at) VALUES
-- Glow Beauty Studio
('00000000-0000-0000-0000-000000000201-0', '00000000-0000-0000-0000-000000000201', 'Bridal Glow Makeup', 'Bridal Glow Makeup for Glow Beauty Studio', 90, 3200, true, NOW()),
('00000000-0000-0000-0000-000000000201-1', '00000000-0000-0000-0000-000000000201', 'Luxury Facial', 'Luxury Facial for Glow Beauty Studio', 60, 2800, true, NOW()),
('00000000-0000-0000-0000-000000000201-2', '00000000-0000-0000-0000-000000000201', 'Hair Styling Session', 'Hair Styling Session for Glow Beauty Studio', 45, 1800, true, NOW()),

-- Iron Fit Gym
('00000000-0000-0000-0000-000000000202-0', '00000000-0000-0000-0000-000000000202', 'Day Pass', 'Day Pass for Iron Fit Gym', 120, 800, true, NOW()),
('00000000-0000-0000-0000-000000000202-1', '00000000-0000-0000-0000-000000000202', 'Personal Training', 'Personal Training for Iron Fit Gym', 60, 2500, true, NOW()),
('00000000-0000-0000-0000-000000000202-2', '00000000-0000-0000-0000-000000000202', 'HIIT Class', 'HIIT Class for Iron Fit Gym', 45, 1000, true, NOW()),

-- Trattoria Roma
('00000000-0000-0000-0000-000000000203-0', '00000000-0000-0000-0000-000000000203', 'Dinner for 2', 'Dinner for 2 for Trattoria Roma', 90, 0, true, NOW()),
('00000000-0000-0000-0000-000000000203-1', '00000000-0000-0000-0000-000000000203', 'Private Dining', 'Private Dining for Trattoria Roma', 180, 5000, true, NOW()),
('00000000-0000-0000-0000-000000000203-2', '00000000-0000-0000-0000-000000000203', 'Chef''s Tasting', 'Chef''s Tasting for Trattoria Roma', 120, 3500, true, NOW()),

-- Zen Spa Wellness
('00000000-0000-0000-0000-000000000204-0', '00000000-0000-0000-0000-000000000204', 'Massage Therapy', 'Massage Therapy for Zen Spa Wellness', 60, 3500, true, NOW()),
('00000000-0000-0000-0000-000000000204-1', '00000000-0000-0000-0000-000000000204', 'Facial Ritual', 'Facial Ritual for Zen Spa Wellness', 45, 2800, true, NOW()),
('00000000-0000-0000-0000-000000000204-2', '00000000-0000-0000-0000-000000000204', 'Spa Package', 'Spa Package for Zen Spa Wellness', 90, 5200, true, NOW()),

-- Urban Coffee
('00000000-0000-0000-0000-000000000205-0', '00000000-0000-0000-0000-000000000205', 'Coffee & Pastry', 'Coffee & Pastry for Urban Coffee', 30, 350, true, NOW()),
('00000000-0000-0000-0000-000000000205-1', '00000000-0000-0000-0000-000000000205', 'Business Meeting Table', 'Business Meeting Table for Urban Coffee', 120, 0, true, NOW()),
('00000000-0000-0000-0000-000000000205-2', '00000000-0000-0000-0000-000000000205', 'Brunch Package', 'Brunch Package for Urban Coffee', 60, 950, true, NOW()),

-- Elite Barber Shop
('00000000-0000-0000-0000-000000000206-0', '00000000-0000-0000-0000-000000000206', 'Classic Haircut', 'Classic Haircut for Elite Barber Shop', 30, 1200, true, NOW()),
('00000000-0000-0000-0000-000000000206-1', '00000000-0000-0000-0000-000000000206', 'Beard Trim', 'Beard Trim for Elite Barber Shop', 20, 700, true, NOW()),
('00000000-0000-0000-0000-000000000206-2', '00000000-0000-0000-0000-000000000206', 'Hot Towel Shave', 'Hot Towel Shave for Elite Barber Shop', 40, 1500, true, NOW()),

-- Smile Dental Clinic
('00000000-0000-0000-0000-000000000207-0', '00000000-0000-0000-0000-000000000207', 'Dental Consultation', 'Dental Consultation for Smile Dental Clinic', 30, 1500, true, NOW()),
('00000000-0000-0000-0000-000000000207-1', '00000000-0000-0000-0000-000000000207', 'Teeth Cleaning', 'Teeth Cleaning for Smile Dental Clinic', 45, 4500, true, NOW()),
('00000000-0000-0000-0000-000000000207-2', '00000000-0000-0000-0000-000000000207', 'Whitening', 'Whitening for Smile Dental Clinic', 60, 12000, true, NOW()),

-- Royal Hotel & Spa
('00000000-0000-0000-0000-000000000208-0', '00000000-0000-0000-0000-000000000208', 'Deluxe Room', 'Deluxe Room for Royal Hotel & Spa', 1440, 15000, true, NOW()),
('00000000-0000-0000-0000-000000000208-1', '00000000-0000-0000-0000-000000000208', 'Suite Package', 'Suite Package for Royal Hotel & Spa', 1440, 28000, true, NOW()),
('00000000-0000-0000-0000-000000000208-2', '00000000-0000-0000-0000-000000000208', 'Spa Day', 'Spa Day for Royal Hotel & Spa', 180, 6500, true, NOW());

-- Step 5: Verify the data was inserted
SELECT COUNT(*) as total_businesses FROM businesses;
SELECT COUNT(*) as total_categories FROM app_categories;
SELECT COUNT(*) as total_services FROM services;
