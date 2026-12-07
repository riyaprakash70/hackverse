// Static website content (the real data - users, hackathons, scores - now comes from the backend).
export { money } from './utils';

export const WINNERS = [['Team Nova', 'Neon Relay 2025'], ['Pixel Forge', 'Ledger Lab 2025'], ['Byte Bandits', 'Pulsehack 2025']]; // shown until real winners exist
export const CHALLENGES = ['AI', 'Fintech', 'Web3', 'Healthcare'];
export const CHALL = [
  ['AI for farmers', 'AI', 'Hard', 'Help a small farmer spot crop disease from a phone photo, even with a weak signal.'],
  ['UPI for the offline', 'Fintech', 'Hard', 'Let people pay when the network drops, and settle safely once it returns.'],
  ['Wallets without seed phrases', 'Web3', 'Medium', 'Make a crypto wallet that your grandmother could recover and use.'],
  ['Clinic queue killer', 'Healthcare', 'Easy', 'Cut waiting-room chaos with a simple token and live queue screen.'],
  ['Carbon meter for campuses', 'Climate', 'Medium', 'Show a campus its energy use in real time and nudge it to waste less.'],
  ['Syllabus remixer', 'Education', 'Easy', 'Turn a dull syllabus into a study plan that fits each student.'],
  ['Bus-route brain', 'Smart cities', 'Medium', 'Predict crowding and delays so commuters can pick a better bus.'],
  ['First-PR finder', 'Open source', 'Easy', 'Match newcomers with beginner-friendly issues that fit their skills.'],
  ['Voice-first banking', 'Fintech', 'Hard', 'Bank by talking, in your own language, without typing a thing.'],
  ['Medicine reminder', 'Healthcare', 'Easy', 'A reminder that works for people who do not use smartphones.'],
];
export const SCHED = [
  ['Day 1', '9:00 AM', 'Opening ceremony and theme reveal'], ['Day 1', '11:00 AM', 'Team formation hour'], ['Day 1', '12:00 PM', 'Hacking begins'],
  ['Day 2', '3:00 PM', 'Mentor check-ins'], ['Day 3', '10:00 AM', 'Submissions close'], ['Day 3', '2:00 PM', 'Final demos to judges'], ['Day 3', '6:00 PM', 'Winners announced'],
];
export const STEPS = [['Discover', 'Browse open hackathons and pick a theme.'], ['Register', 'Create an account and join in one click.'], ['Build', 'Form a team and ship your idea.'], ['Submit', 'Share your repo and demo link.'], ['Get evaluated', 'Judges score five criteria out of ten.'], ['Win', 'Prizes, certificates and bragging rights.']];
export const CRITERIA = [
  ['Innovation', 'Is the idea fresh, or a clever take on something familiar?'], ['Technical implementation', 'Does it really work, and is it built with care?'],
  ['UI and UX', 'Is it clear, pleasant and easy to use?'], ['Impact', 'Would it make a real difference to real people?'], ['Presentation', 'Was the story and demo easy to follow?'],
];
export const PERKS = [['Certificate', 'Every participant gets a verifiable certificate.'], ['Mentors', 'Industry mentors on call through the whole event.'], ['Swag', 'Stickers, tees and goodies for all teams.'], ['Fast-track', 'Top teams get a spot in E-Cell incubation talks.']];
export const SPECIAL = [['Best UI', 'For the project that feels the best to use.', '#B9E8FF'], ['Best impact', 'For the idea that helps the most people.', '#FFD0D0'], ["People's choice", 'Voted by everyone in the room.', '#E6E0FF']];
export const FAQ = [['Who can join?', 'Any enrolled college student, solo or in a team of up to four.'], ['Does it cost anything?', 'No. Registration is free.'], ['What do I submit?', 'A repository link, a demo link and a short write-up.'], ['How are projects scored?', 'Each judge scores five criteria out of ten. Your final score is the average of all judges.']];
