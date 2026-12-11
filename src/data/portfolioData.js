/**
 * Narayan Sahu - Developer Portfolio Data
 * Centralized data repository for easy customization and maintenance
 */

export const personalInfo = {
  name: "Narayan Sahu",
  firstName: "Narayan",
  lastName: "Sahu",
  monogram: "NS",
  role: "MERN Stack Developer",
  badge: "</> MERN Stack Developer",
  shortBio: "Passionate MERN Stack Developer with a strong foundation in modern web development. I enjoy building scalable applications, creating intuitive user experiences, and turning ideas into practical digital solutions.",
  fullBio: [
    "I’m Narayan Sahu, a Full-Stack Developer and B.Tech CSE (AIML) student who builds clean, scalable web applications that solve practical problems. With hands-on MERN stack experience—including shipping core features, REST API integrations, and a multi-role ERP platform during my internship at SyrAnexoom Software—I bridge responsive React and Tailwind frontends with reliable Node, Express, and MongoDB backends.",
    "My approach combines end-to-end ownership with a strong systems foundation. Starting from a Diploma in IT and earning Cisco CCNA and cybersecurity certifications gave me a solid grasp of networking, security, and how applications run under the hood. I focus on real-world utility, whether streamlining internal workflows or building an Android E-Attendance system used by 300+ users.",
    "Outside of core web development, I enjoy exploring how AI/ML can make everyday tools smarter, such as building Agri Sphere with AI-powered crop disease diagnosis and chatbot support. I’m currently open to software engineering internships and full-stack roles—feel free to check out my work on GitHub, connect on LinkedIn, or reach out at narayan32057@gmail.com."
  ],
  location: "Bhubaneswar, Odisha, India",
  email: "narayan32057@gmail.com",
  phone: "+91 8763583143",
  availability: "Open to Full-time Opportunities & Select Freelance Projects",
  resumeUrl: "/resume.pdf", // Configurable resume path
  socialLinks: {
    github: "https://www.github.com/Narayan-143",
    linkedin: "https://www.linkedin.com/in/narayan-sahu-ns",
    twitter: "https://twitter.com",
    leetcode: "https://leetcode.com"
  }
};

export const navLinks = [
  { name: "Home", href: "#home" },
  { name: "About", href: "#about" },
  { name: "Projects", href: "#projects" },
  { name: "Skills", href: "#skills" },
  { name: "Experience", href: "#experience" },
  { name: "Education", href: "#education" },
  { name: "Contact", href: "#contact" }
];

export const techStackHighlights = [
  { name: "MongoDB", category: "Database", icon: "Database" },
  { name: "Express.js", category: "Backend", icon: "Server" },
  { name: "React.js", category: "Frontend", icon: "Atom" },
  { name: "Node.js", category: "Runtime", icon: "Cpu" }
];

export const keyTraits = [
  {
    title: "Full-Stack Synergy",
    desc: "Seamless bridge between responsive React UI and scalable Node/Express microservices.",
    icon: "Layers"
  },
  {
    title: "Database Modeling",
    desc: "Optimized MongoDB schema design, indexing, and aggregation pipelines.",
    icon: "Database"
  },
  {
    title: "API Design & Security",
    desc: "RESTful APIs secured with JWT authentication, multi-role access control (Admin, Manager, Staff), and strict data validation.",
    icon: "ShieldCheck"
  },
  {
    title: "Modern UI / UX",
    desc: "Pixel-perfect layouts with Tailwind CSS, fluid animations, and mobile-first responsiveness.",
    icon: "Sparkles"
  }
];

export const projectsData = [
  {
    id: "mini-crm-ai",
    title: "Mini CRM with AI Assist",
    badge: "Full Stack • AI & CRM",
    category: "AI & CRM",
    domainTag: "AI & CRM",
    description: "A clean, full-stack Customer Relationship Management (CRM) web application with secure JWT authentication, contact & deal management, a 5-stage drag-and-drop Kanban pipeline, and an AI-powered follow-up email draft generator.",
    cardTechPills: ["React", "Node.js", "Express.js", "MongoDB", "Tailwind CSS"],
    cardTechRemaining: "+4 more",
    modalOverview: "Helps sales reps and small business owners manage customer interactions and deal pipelines in one unified dashboard with strict per-user data isolation, real-time stage syncing (PATCH /api/deals/:id/stage), and AI follow-up email drafts generated for review (never sent automatically).",
    features: [
      "JWT & bcryptjs authentication with protected routes and strict per-user data isolation",
      "Contact CRUD, instant search (name, email, company, phone), and /contacts/:id detail view",
      "5-stage interactive Kanban board (New -> Contacted -> Qualified -> Won -> Lost) with MongoDB sync",
      "AI follow-up email generator using deal context & contact notes with one-click copy and safe review flow"
    ],
    technologies: [
      "React",
      "Vite",
      "React Router v6",
      "Tailwind CSS",
      "Axios",
      "Lucide React",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Mongoose",
      "JWT",
      "Google Generative AI SDK"
    ],
    githubUrl: "https://github.com/Narayan-143/CRM",
    liveUrl: "https://crm-gamma-teal-53.vercel.app/",
    image: "/projects/crm.png",
    featured: true
  },
  {
    id: "mykit-food-commerce",
    title: "MyKit",
    badge: "Full Stack • Food & Commerce",
    category: "Commerce & Ops",
    domainTag: "Commerce & Ops",
    description: "End-to-end culinary ordering platform and restaurant fulfillment command center featuring a 28+ item menu, persistent Redux cart with 5% GST calculation, live order tracking, and a protected staff dashboard.",
    cardTechPills: ["Next.js", "TypeScript", "Tailwind CSS", "MongoDB"],
    cardTechRemaining: "+4 more",
    modalOverview: "Built with Next.js 16+ App Router and strict TypeScript, MyKit pairs a customer ordering flow (search, category filters, slide-over/dedicated cart, Zod-validated checkout with Indian mobile regex, demo payments, and 5-second live order status polling) with a cookie-JWT-protected /admin fulfillment portal.",
    features: [
      "Dynamic menu catalog (28+ items across 7 categories) with instant search, category filters, and ₹ pricing",
      "localStorage + Redux Toolkit cart persistence with subtotal, 5% GST, and grand total calculation",
      "Live /order/[orderNumber] progression timeline (Pending -> Accepted -> Preparing -> Completed) with 5s polling",
      "Cookie-based JWT staff portal (/admin, /admin/orders, /admin/orders/[id]) with real-time metrics and status transitions"
    ],
    technologies: [
      "Next.js 16+",
      "TypeScript",
      "Tailwind CSS v4",
      "Lucide React",
      "MongoDB",
      "Mongoose",
      "Redux Toolkit",
      "React Hook Form",
      "jose (JWT)",
      "Vitest",
      "React Testing Library"
    ],
    githubUrl: "https://github.com/Narayan-143/MyKit",
    liveUrl: "https://mykit-kappa.vercel.app/",
    image: "/projects/mykit.png",
    featured: true
  },
  {
    id: "agrisphere-smart-agri",
    title: "AgriSphere – AI-Powered Smart Agriculture Platform",
    badge: "Full Stack • AgriTech & AI",
    category: "AgriTech & AI",
    domainTag: "AgriTech & AI",
    description: "Hackathon smart agriculture platform (Team Hack to Harvest) combining EfficientNet-B2 crop disease detection, an AI farming chatbot, crop/disease resource hubs, and an AgriMart marketplace.",
    cardTechPills: ["React.js", "Tailwind CSS", "Firebase", "Python / PyTorch"],
    cardTechRemaining: "+3 more",
    modalOverview: "Bridges traditional farming and modern tech by enabling farmers to upload leaf images for AI crop disease classification, ask farming questions via an interactive assistant, access agricultural guidance, and browse farming products in AgriMart.",
    features: [
      "AI crop disease detection using a PyTorch / EfficientNet-B2 model trained on PlantVillage",
      "Interactive AI agricultural chatbot for crop care, diseases, and farming practices",
      "AgriMart marketplace and farming resource hub for accessible agricultural support",
      "Responsive React & Tailwind UI backed by Firebase and Cloudinary media management"
    ],
    technologies: [
      "React.js",
      "Tailwind CSS",
      "Firebase",
      "EfficientNet-B2",
      "PlantVillage Dataset",
      "Google Colab"
    ],
    githubUrl: "https://github.com/Narayan-143/AgriSphere",
    liveUrl: "https://agri-sphare.vercel.app/",
    image: "/projects/agrisphere.png",
    featured: true
  },
  {
    id: "e-attendance-system",
    title: "E-Attendance System – Android Attendance Management Application",
    badge: "Full Stack • Android Mobile",
    category: "Android Mobile",
    domainTag: "Android Mobile",
    description: "Diploma Android application built with Java, XML, Android Studio, and Firebase to digitize classroom attendance with role-based access for HODs, faculty, and students, anti-proxy checks, and PDF reports.",
    cardTechPills: ["Java", "XML", "Android Studio", "Firebase"],
    cardTechRemaining: null,
    modalOverview: "Digitizes manual paper attendance for educational institutions with dedicated interfaces for HODs, faculty members, and students, supporting digital attendance tracking, anti-proxy controls, student record views, and PDF attendance report generation.",
    features: [
      "Role-based access and separate workflows for HODs, faculty members, and students",
      "Digital attendance recording, student attendance tracking, and anti-proxy attendance mechanisms",
      "PDF attendance report generation for institutional records and oversight",
      "Firebase backend for authentication, data management, and real-time sync"
    ],
    technologies: [
      "Java",
      "XML",
      "Android Studio",
      "Firebase"
    ],
    githubUrl: null,
    liveUrl: null,
    image: null,
    featured: true
  },
  {
    id: "erp-system-enterprise",
    title: "ERP System – Enterprise Resource Management Web Application",
    subtitle: "Internship Project | MERN Stack Development (SyrAnexoom Software Pvt. Ltd.)",
    badge: "Full Stack • Enterprise & ERP",
    category: "Enterprise & ERP",
    domainTag: "Enterprise & ERP",
    description: "Web-based Enterprise Resource Planning (ERP) application built during my MERN Stack internship at SyrAnexoom Software Pvt. Ltd. to centralize business workflows, REST API integrations, authentication, and Role-Based Access Control (RBAC) in a responsive interface.",
    cardTechPills: ["React.js", "JavaScript", "REST APIs", "RBAC"],
    cardTechRemaining: "+2 more",
    modalOverview: "Developed during my MERN Stack Development internship at SyrAnexoom Software Pvt. Ltd., this web-based ERP platform centralizes organizational workflows, user access, and structured data operations into a unified, responsive interface across business modules.",
    features: [
      "Centralized management organizing business information and operational workflows in one platform",
      "Authentication system supporting secure application access and identity management",
      "Role-Based Access Control (RBAC) restricting features and permissions by user role",
      "REST API integration connecting frontend components with backend services for data workflows",
      "Responsive UI built for smooth usability across desktop and smaller screen sizes"
    ],
    technologies: [
      "React.js",
      "JavaScript",
      "REST APIs",
      "Authentication",
      "RBAC",
      "MongoDB" ,
      "Backend Services"
    ],
    githubUrl: null,
    liveUrl: null,
    image: null,
    featured: true
  }
];

export const skillsData = [
  {
    id: "programming-languages",
    title: "Programming Languages",
    subtitle: "Core Coding & Logic",
    icon: "Terminal",
    skills: [
      { name: "C", level: "Intermediate" },
      { name: "Java", level: "Advanced" },
      { name: "Python", level: "Intermediate" },
      { name: "JavaScript", level: "Advanced" }
    ]
  },
  {
    id: "frontend-dev",
    title: "Frontend Development",
    subtitle: "UI & Client Architecture",
    icon: "Layout",
    skills: [
      { name: "React.js", level: "Advanced" },
      { name: "HTML5", level: "Advanced" },
      { name: "CSS3", level: "Advanced" },
      { name: "Tailwind CSS", level: "Advanced" },
      { name: "XML", level: "Intermediate" },
      { name: "Responsive Web Design", level: "Intermediate" }
    ]
  },
  {
    id: "backend-dev",
    title: "Backend Development",
    subtitle: "Server & REST Services",
    icon: "Server",
    skills: [
      { name: "Node.js", level: "Advanced" },
      { name: "Express.js", level: "Intermediate" },
      { name: "REST API Development", level: "Advanced" },
      { name: "PHP", level: "Intermediate" }
    ]
  },
  {
    id: "databases",
    title: "Databases",
    subtitle: "NoSQL & Relational Stores",
    icon: "Database",
    skills: [
      { name: "MongoDB", level: "Advanced" },
      { name: "MySQL", level: "Intermediate" },
      { name: "Firebase", level: "Advanced" }
    ]
  },
  {
    id: "ai-ml",
    title: "AI & Machine Learning",
    subtitle: "Models, Deep Learning & Vision",
    icon: "Brain",
    skills: [
      { name: "PyTorch", level: "Beginner" },
      { name: "EfficientNet-B2", level: "Beginner" },
      { name: "Machine Learning Fundamentals", level: "Intermediate" },
      { name: "Deep Learning Fundamentals", level: "Intermediate" },
      { name: "AI-Based Image Classification", level: "Intermediate" },
      { name: "PySpark", level: "Beginner" },
      { name: "Data Analysis & Statistical Testing", level: "Beginner" }
    ]
  },
  {
    id: "android-dev",
    title: "Android Development",
    subtitle: "Native Mobile Applications",
    icon: "Smartphone",
    skills: [
      { name: "Android Studio", level: "Intermediate" },
      { name: "Java for Android", level: "Intermediate" },
      { name: "XML Layouts", level: "Intermediate" },
      { name: "Firebase Integration", level: "Advanced" }
    ]
  },
  {
    id: "tools-platforms",
    title: "Tools & Platforms",
    subtitle: "Developer Tooling & Environments",
    icon: "Wrench",
    skills: [
      { name: "Git & GitHub", level: "Advanced" },
      { name: "Docker", level: "Intermediate" },
      { name: "Jupyter Notebook", level: "Intermediate" },
      { name: "Google Colab", level: "Intermediate" },
      { name: "Visual Studio Code", level: "Advanced" },
      { name: "Android Studio", level: "Intermediate" }
    ]
  },
  {
    id: "deployment-workflow",
    title: "Deployment & Development Workflow",
    subtitle: "CI/CD, Cloud & Full-Stack Sync",
    icon: "Cloud",
    skills: [
      { name: "Vercel", level: "Advanced" },
      { name: "Git & Version Control", level: "Intermediate" },
      { name: "REST API Integration", level: "Advanced" },
      { name: "Frontend–Backend Integration", level: "Advanced" },
      { name: "MongoDB Atlas", level: "Intermediate" }
    ]
  },
  {
    id: "cs-fundamentals",
    title: "Computer Science Fundamentals",
    subtitle: "Systems, Algorithms & Networking",
    icon: "Binary",
    skills: [
      { name: "Data Structures & Algorithms (DSA)", level: "Intermediate" },
      { name: "Object-Oriented Programming (OOP)", level: "Advanced" },
      { name: "Computer Networks", level: "Intermediate" },
      { name: "TCP/IP", level: "Intermediate" },
      { name: "HTTP / HTTPS", level: "Advanced" },
      { name: "DNS", level: "Intermediate" }
    ]
  }
];

export const experienceData = [
  {
    id: "exp-castack",
    role: "Software Developer Intern",
    company: "Castack Technologies",
    location: "Remote, India",
    period: "November 2026 – Present",
    isCurrent: true,
    type: "Internship",
    description: "Currently working as a Software Developer Intern, contributing to software development activities and application development. Involved in building and maintaining application components, implementing features, and working with modern web technologies.",
    focusHeader: "Role & Focus Areas:",
    achievements: [
      "Contributing to software development and application implementation.",
      "Working on frontend and backend development tasks.",
      "Developing and maintaining application components.",
      "Working with APIs, databases, and application workflows.",
      "Collaborating with team members to implement software features and resolve development issues.",
      "Applying programming concepts and problem-solving skills to real-world development tasks."
    ],
    technologies: ["MERN Stack", "JavaScript", "React.js", "Node.js", "Express.js", "MongoDB"]
  },
  {
    id: "exp-syranexoom",
    role: "MERN Stack Development Intern",
    company: "SyrAnexoom Software Pvt. Ltd.",
    location: "Remote, India",
    period: "December 2025 – July 2026",
    isCurrent: false,
    type: "Internship",
    description: "Worked as a MERN Stack Development Intern, contributing to the development of an enterprise-level ERP (Enterprise Resource Planning) web application. Gained practical experience in full-stack development, API integration, authentication, and role-based access management.",
    focusHeader: "Key Responsibilities & Contributions:",
    achievements: [
      "Developed and maintained interactive frontend components using React.js.",
      "Integrated REST APIs to enable seamless communication between frontend and backend services.",
      "Worked on user authentication and Role-Based Access Control (RBAC).",
      "Contributed to enterprise application workflows and data management interfaces.",
      "Collaborated with the development team to implement application features and improve functionality."
    ],
    technologies: ["React.js", "JavaScript", "Node.js", "Express.js", "MongoDB", "REST APIs", "Authentication", "RBAC"]
  }
];

export const educationData = [
  {
    id: "edu-btech",
    degree: "B.Tech",
    field: "Computer Science & Engineering (Artificial Intelligence & Machine Learning)",
    institution: "Gandhi Engineering College (Autonomous), Bhubaneswar, Odisha",
    affiliation: "Affiliated to Biju Patnaik University of Technology (BPUT)",
    location: "Bhubaneswar, Odisha",
    period: "2024 – 2027",
    status: "Currently Pursuing",
    isCurrent: true,
    grade: "Currently Pursuing"
  },
  {
    id: "edu-diploma",
    degree: "Diploma",
    field: "Information Technology Engineering",
    institution: "Uma Charan Pattnaik Engineering School, Berhampur, Odisha",
    affiliation: "State Council for Technical Education & Vocational Training (SCTE&VT)",
    location: "Berhampur, Odisha",
    period: "2021 – 2024",
    status: "Completed",
    isCurrent: false,
    grade: "Aggregate: 70.82%"
  }
];

export const certificationsData = [
  {
    id: "cert-ibm-ai-prompts",
    title: "Craft Precise Prompts for AI Models",
    issuer: "IBM SkillsBuild",
    date: "March 2026",
    credentialUrl: "https://www.credly.com/badges/6f6cfff5-be46-4142-98b0-e18b96bd945c/public_url",
    description: "Demonstrates proficiency in crafting effective prompts for AI models, including Large Language Models (LLMs). Covers prompt engineering techniques, identifying appropriate use cases, applying best practices, and developing flexible prompt templates using variables to generate structured and relevant AI outputs."
  },
  {
    id: "cert-ibm-web-dev",
    title: "Web Development Fundamentals",
    issuer: "IBM SkillsBuild",
    date: "July 2025",
    credentialUrl: "https://www.credly.com/badges/f7dd040a-ab55-4176-a5d1-e906c8b06a8a/public_url",
    description: "Covers foundational concepts of web development, including essential technologies and principles involved in building web-based applications."
  },
  {
    id: "cert-ccna-enterprise",
    title: "CCNA: Enterprise Networking, Security, and Automation",
    issuer: "Cisco Networking Academy",
    date: "December 2023",
    credentialUrl: "https://www.credly.com/badges/80f8fb48-4b7f-4d12-91d4-e39dd4464aff/public_url",
    description: "Covers enterprise networking concepts, network security fundamentals, automation principles, and the configuration and management of enterprise network infrastructures."
  },
  {
    id: "cert-ccna-switching",
    title: "CCNA: Switching, Routing, and Wireless Essentials",
    issuer: "Cisco Networking Academy",
    date: "November 2023",
    credentialUrl: "https://www.credly.com/badges/20691237-725c-4204-b968-b76e18d04fdd/public_url",
    description: "Covers networking fundamentals, switching and routing concepts, wireless networking, IP connectivity, and the configuration and troubleshooting of network infrastructure."
  },
  {
    id: "cert-cisco-cybersecurity",
    title: "Introduction to Cybersecurity",
    issuer: "Cisco Networking Academy",
    date: "October 2022",
    credentialUrl: "https://www.credly.com/badges/1b9686c5-d693-4459-97b0-00a299fd6b35/public_url",
    description: "Introduces cybersecurity fundamentals, common cyber threats, security principles, and best practices for protecting digital systems, networks, and information."
  },
  {
    id: "cert-cisco-it-essentials",
    title: "IT Essentials",
    issuer: "Cisco Networking Academy",
    date: "June 2022",
    credentialUrl: "https://www.credly.com/badges/e31f0c9e-ac3d-4cc2-8c79-e0f59a716c70/public_url",
    description: "Covers fundamental IT concepts, computer hardware and software, operating systems, networking basics, troubleshooting, and computer maintenance."
  }
];
