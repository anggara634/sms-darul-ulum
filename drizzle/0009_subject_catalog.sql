INSERT INTO `subjects` (`code`, `name`, `category`, `isActive`) VALUES
  ('BIND', 'Bahasa Indonesia', 'general', 1),
  ('IPAS', 'IPAS', 'general', 1),
  ('PJOK', 'PJOK', 'general', 1),
  ('SENI', 'Seni', 'general', 1),
  ('BING', 'Bahasa Inggris', 'general', 1),
  ('AQID', 'Aqidah', 'islamic', 1),
  ('AKHL', 'Akhlak', 'islamic', 1),
  ('SIRAH', 'Sirah', 'islamic', 1),
  ('DOA', 'Doa', 'islamic', 1)
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `category` = VALUES(`category`),
  `isActive` = 1;
