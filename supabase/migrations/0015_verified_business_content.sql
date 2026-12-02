-- Verified portfolio-to-business content integration.
-- This migration does not publish fabricated outcomes, certifications, prices, or testimonials.

alter table public.projects
  add column if not exists repository_url text;

-- Existing values remain compatible: this only applies to GitHub URLs or NULL.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_repository_url_github_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_repository_url_github_check
      check (
        repository_url is null
        or repository_url ~* '^https://github\.com/[^/[:space:]]+/[^/[:space:]]+/?$'
      );
  end if;
end $$;

-- Keep existing catalogue records and improve their scope/category only.
update public.services
set
  category = 'software-development',
  short_description = 'Fast, secure business websites.',
  description = 'Responsive website design and development for a clear, maintainable online presence.',
  features = '["Responsive design","SEO setup","Contact forms","Hosting setup"]'::jsonb,
  updated_at = now()
where slug = 'website-development';

update public.services
set
  category = 'software-development',
  short_description = 'Custom web applications with accounts, dashboards and APIs.',
  description = 'Full-stack web applications designed around a business workflow, from frontend interfaces to backend APIs and database design.',
  features = '["User accounts","Admin dashboard","API integration","Database design","Automated tests"]'::jsonb,
  updated_at = now()
where slug = 'web-application-development';

update public.services
set
  category = 'cybersecurity',
  short_description = 'Application and infrastructure security assessment.',
  description = 'A scoped review to identify security weaknesses and provide a prioritised fix list.',
  features = '["Vulnerability assessment","Written report","Fix guidance","Retest"]'::jsonb,
  updated_at = now()
where slug = 'security-audit';

-- Additional services are published with custom quotes only; no prices or timelines are invented.
insert into public.services (name, slug, short_description, description, category, starting_price, pricing_type, features, is_featured, is_active, display_order)
values
  ('IT Support and Maintenance', 'it-support-maintenance', 'Practical IT support and maintenance.', 'Computer support, troubleshooting and maintenance for day-to-day business technology.', 'infrastructure', null, 'custom_quote', '["IT troubleshooting","Computer maintenance","Technical support"]', false, true, 10),
  ('Computer Repair and Troubleshooting', 'computer-repair-troubleshooting', 'Diagnosis and repair of computer issues.', 'Troubleshooting for hardware, software and operating system problems.', 'infrastructure', null, 'custom_quote', '["Hardware diagnosis","Software troubleshooting","System repair"]', false, true, 11),
  ('Operating System Setup', 'operating-system-setup', 'Operating system installation and configuration.', 'Installation and setup of operating systems for workstations and other business devices.', 'infrastructure', null, 'custom_quote', '["Operating system installation","Initial configuration","Security setup"]', false, true, 12),
  ('Network Installation and Administration', 'network-installation-administration', 'Network setup and ongoing administration.', 'Network installation, configuration and monitoring tailored to the required environment.', 'infrastructure', null, 'custom_quote', '["Network installation","Configuration","Administration","Monitoring"]', false, true, 13),
  ('Website Hosting and Maintenance', 'website-hosting-maintenance', 'Hosting setup and ongoing website maintenance.', 'Deployment, hosting configuration and maintenance for business websites.', 'digital-data', null, 'custom_quote', '["Hosting setup","Deployment","Updates","Maintenance"]', false, true, 20),
  ('Search Engine Optimisation', 'search-engine-optimisation', 'Technical and on-page search optimisation.', 'SEO improvements covering site structure, metadata and maintainable implementation.', 'digital-data', null, 'custom_quote', '["Technical SEO","Metadata","Search visibility review"]', false, true, 21),
  ('Data Analysis and Reporting', 'data-analysis-reporting', 'Data processing and reporting for business operations.', 'Structured data analysis and reporting dashboards based on available business data.', 'digital-data', null, 'custom_quote', '["Data processing","Reports","Dashboard development"]', false, true, 22),
  ('Computer and Programming Training', 'computer-programming-training', 'Practical computer and programming training.', 'Training organised around practical digital, computer and software development skills.', 'digital-data', null, 'custom_quote', '["Computer basics","Programming fundamentals","Practical exercises"]', false, true, 23)
on conflict (slug) do update set
  name = excluded.name,
  short_description = excluded.short_description,
  description = excluded.description,
  category = excluded.category,
  starting_price = null,
  pricing_type = 'custom_quote',
  features = excluded.features,
  is_active = true,
  display_order = excluded.display_order,
  updated_at = now();

-- Verified company profile. Mission and vision remain unavailable rather than publishing draft text.
update public.company_profile
set
  company_name = 'Nexyvon Technologies',
  introduction = 'Nexyvon Technologies helps organizations design, build and secure practical digital products.',
  background = 'Geotech presents Nexyvon Technologies as a software development and cybersecurity consultancy. The company combines web application development, application security, database design and technical support through a security-aware delivery approach.',
  core_values = '["Quality","Integrity","Security","Reliability","Client focus"]'::jsonb,
  objectives = '["Understand client goals","Build maintainable software","Apply security-minded implementation","Support dependable systems"]'::jsonb,
  capabilities = '["HTML","CSS","JavaScript","TypeScript","React","Next.js","Vite","Tailwind CSS","Node.js","NestJS","Python","Django","Django REST Framework","FastAPI","PostgreSQL","Prisma","Supabase","Docker","Linux","Nginx","Git","OWASP","Authentication","Authorization","RBAC","JWT","RLS"]'::jsonb,
  team = '[
    {"name":"Geoffrey Akoo","role":"Full-Stack Developer & Cybersecurity Analyst","bio":"I build practical digital products with a strong emphasis on security, maintainability, and clear product thinking. I design and build modern web applications and platform systems across frontend interfaces, backend logic, data access, and resilient product architecture. Education: Bachelor of Science in Information and Communication Technology, Jaramogi Oginga Odinga University of Science and Technology (JOOUST), September 2023 to April 2027. Location: Bondo, Siaya County, Kenya. Professional development: Cisco Introduction to Cybersecurity, Cisco Artificial Intelligence, Cisco Basic Networking, Introduction to JavaScript, and Python Essentials."}
  ]'::jsonb,
  contact = coalesce(contact, '{}'::jsonb) || '{
    "whatsapp":"+254768998191",
    "address":"Bondo, Siaya County, Kenya",
    "linkedin":"https://www.linkedin.com/in/geoffreyakoo254/",
    "github":"https://github.com/Geotech-ally",
    "facebook":"https://www.facebook.com/geoffreyakoo",
    "instagram":"https://www.instagram.com/akoo_254/",
    "professional_email":"lemkwangjaline@gmail.com"
  }'::jsonb,
  is_published = true,
  updated_at = now()
where slug = 'default';

-- Selected project evidence. Only repository-backed descriptions and technology stacks are seeded.
insert into public.projects (title, slug, summary, problem, solution, result, technologies, repository_url, is_published, display_order)
values
  ('DataLens', 'datalens', 'A multi-tenant SaaS analytics platform for secure data processing and operational reporting.', 'Organisations need analytics workflows that protect tenant data while supporting dashboards and reporting.', 'DataLens separates analytics and backend services and applies organisation-scoped access and role-based access patterns.', null, '["React","TypeScript","Django","Django REST Framework","FastAPI","PostgreSQL","JWT","RBAC","Docker"]', 'https://github.com/Geotech-ally/saas-analytics', true, 1),
  ('Siaya Community Digital Hub Learning Platform', 'siaya-community-digital-hub', 'A community learning platform for digital education resources, course workflows and user-focused learning experiences.', 'Learners need structured access to education resources, courses and quizzes.', 'The platform combines a Next.js interface with a NestJS REST API, Prisma database access and JWT-based user workflows.', null, '["Next.js","NestJS","Prisma","PostgreSQL","TypeScript","REST API","JWT"]', 'https://github.com/Geotech-ally/Siaya-Community-Digital-Hub-Learning-Platfrom', true, 2),
  ('Portfolio and CMS', 'portfolio-and-cms', 'A React and Supabase-powered portfolio and content management application.', 'A public professional portfolio needs database-backed content and a managed administrative workflow.', 'The application uses React, TanStack Query and Supabase authentication with public content and row-level security for content access.', null, '["React","TypeScript","Vite","Tailwind CSS","Supabase","PostgreSQL","TanStack Query"]', 'https://github.com/Geotech-ally/Portfolio', true, 3),
  ('Health Management System', 'health-management-system', 'A healthcare operations application organised around patient, doctor, appointment, finance, pharmacy and laboratory workflows.', 'Healthcare operations involve separate but related records and workflows that need structured API access.', 'The project uses a modular Django REST backend with a React and Vite frontend and JWT-based authentication.', null, '["React","Django","Django REST Framework","PostgreSQL","JWT","Vite"]', 'https://github.com/Geotech-ally/Health', true, 4),
  ('Smart Voting System', 'smart-voting-system', 'A blockchain-based voting application using a React frontend and Solidity smart contracts.', 'A voting workflow needs a clear wallet-based interface and verifiable smart-contract logic.', 'The application connects a React interface to Solidity contracts deployed through a Hardhat and Ethereum development workflow.', null, '["React","TypeScript","Vite","Solidity","Hardhat","Ethereum","MetaMask","Tailwind CSS"]', 'https://github.com/Geotech-ally/SmartVotingSystem', true, 5)
on conflict (slug) do nothing;

-- Rollback/recovery:
-- If 0015 must be removed, do not drop repository_url without first preserving existing project data.
-- Revert seed updates separately in a reviewed migration; remove only 0015-created slug records if they are
-- definitively unneeded, then drop projects_repository_url_github_check and repository_url.
