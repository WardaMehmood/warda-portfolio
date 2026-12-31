// Every fact and link on the site. Sections read from here, so edits happen in one place.
export const person = {
  name: 'Warda Mehmood',
  role: 'UI/UX designer and software engineer',
  place: 'Peshawar, Pakistan',
  email: 'wardamehmood8@gmail.com',
  linkedin: 'https://www.linkedin.com/in/warda-mehmood-212101292/',
  github: 'https://github.com/WardaMehmood',
  // The access key from web3forms.com. It is meant to be public. With it, the letter is sent
  // from the page itself; while it is empty, the visitor's own email app opens instead.
  formKey: '',
};

export const cvs = [
  { name: 'Simple CV', note: 'One column, for jobs', file: `${import.meta.env.BASE_URL}Warda_Mehmood_CV.pdf` },
  { name: 'European CV', note: 'Europass style', file: `${import.meta.env.BASE_URL}Warda_Mehmood_CV_Europass.pdf` },
];

export const solvia = {
  name: 'Solvia Codes',
  role: 'Co-founder and Senior Frontend Developer',
  text: 'We build client products in a team of four.',
  link: 'https://www.solvia.codes',
};

export type Project = { id: string; title: string; text: string; role?: string; tools: string[]; link?: string; repo?: string };
export const projects: Project[] = [
  { id: 'educatex', title: 'EducateX Hub', text: 'An AI teaching platform where teachers create lecture plans, slides and quizzes, and classes play live quiz games.', role: 'University project, built by a team of two developers', tools: ['AI', 'Web app'], link: 'https://educatexhub.live', repo: 'https://github.com/WardaMehmood/Educatex-hub' },
  { id: 'quizior', title: 'Quizior', text: 'A web-based quiz platform, presented at TECHMESH ’26.', role: 'I designed the interface and built the frontend', tools: ['HTML', 'CSS', 'JavaScript', 'PHP'], link: 'https://www.quizior.live/' },
  { id: 'skyline', title: 'Skyline', text: 'A bus ticket booking system for travel between cities.', role: 'I built the seat booking screen and the database', tools: ['PHP', 'MySQL', 'JavaScript'] },
  { id: 'excursion', title: 'Excursion Society', text: 'A website for a university society, with event showcases.', tools: ['React', 'Vite', 'CSS Modules'], link: 'https://excusrsion.live/', repo: 'https://github.com/WardaMehmood/Excursion-Society-websie' },
  { id: 'gamevault', title: 'GameVault', text: 'A game browsing site with search, genre filters, and dark and light modes.', role: 'Built during my Zynvex internship', tools: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'], repo: 'https://github.com/WardaMehmood/GameVault' },
  { id: 'cubot', title: 'Cubot', text: 'Sends university LMS assignment alerts straight to WhatsApp.', tools: ['React', 'Node.js', 'WhatsApp API'] },
  { id: 'wardrobe', title: 'WardrobeAI', text: 'A prototype and frontend for an AI outfit assistant.', tools: ['React', 'Tailwind CSS', 'Figma'], repo: 'https://github.com/WardaMehmood/AI-wardrobe' },
  { id: 'feedback', title: 'Feedback Management System', text: 'Collects student feedback, with an admin dashboard to view and filter it.', tools: ['PHP', 'MySQL', 'SMTP'] },
];

export const experience: { place: string; role: string; when?: string; text?: string; link?: string }[] = [
  { place: 'Apex IT Solution', role: 'Web Developer Intern', when: 'From June 2026', text: 'I turned designs into responsive web pages with the team.' },
  { place: 'Alkhidmat', role: 'Intern', when: '11 July to 5 September 2026, 8 weeks' },
  { place: 'FlyRank', role: 'Intern, remote', when: '1 July to 3 September 2026', text: 'I followed the frontend AI engineering track.' },
  { place: 'Zynvex', role: 'Frontend Development Intern', when: '2026, 6 weeks, remote', text: 'I built GameVault and presented it at the closing Demo Day.' },
  { place: 'ISPR', role: 'Student Intern', when: 'January to February 2026, 8 weeks', text: 'I took part in sessions and general work at a national government organization.' },
];

export const skills = [
  { group: 'Frontend', items: ['React', 'Next.js', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS', 'Framer Motion'] },
  { group: 'Design', items: ['Figma', 'Prototyping', 'Interface design'] },
  { group: 'Data and backend', items: ['MySQL', 'Database design', 'PHP (basic)', 'Python (basic)'] },
  { group: 'Ship and share', items: ['Git', 'GitHub', 'Vercel', 'WordPress', 'SEO', 'Digital marketing'] },
];

export const achievements = [
  { title: 'Winner, Sketch Designing', event: 'TECHMESH, City University', text: 'I also helped organize the event.', win: true },
  { title: 'Presented Quizior', event: 'TECHMESH ’26, UET Peshawar', text: 'I represented Team NEXIOR in front of the judges.' },
  { title: 'Coding, then idea pitching', event: 'Visio Spark', text: 'I competed in on-spot coding, and later entered idea pitching.' },
];

export const certificates: { title: string; by: string; image?: string }[] = [
  { title: 'SEO and Digital Marketing', by: 'NAVTTC' },
  { title: 'Cybersecurity Essentials', by: 'Cisco Networking Academy' },
  { title: 'HTML, CSS and JavaScript', by: 'Cisco Networking Academy' },
];
