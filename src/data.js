const names=['Neon Relay','Ledger Lab','Chain Reaction','Pulsehack','Greenline','Syllabus 2.0','Metro Mind','Patch Party'];
const themes=['AI for Bharat','Fintech rails','Web3 commons','Health stack','Climate ops','Education','Smart cities','Open source'];
const status=['open','open','upcoming','open','upcoming','ended','ended','open'];
export const HACKS=names.map((name,i)=>({id:'h'+(i+1),name,theme:themes[i],org:'E-Cell Geeta University',status:status[i],
 start:`2026-11-${10+i}`,end:`2026-11-${12+i}`,deadline:`2026-11-0${i+1}`,prize:(i+1)*25000,people:120+i*37,registered:['h1','h4','h6','h3'].includes('h'+(i+1))?['participant@hackverse.com']:[]}));
// Demo accounts. Replace with a real API later: only AuthContext touches this.
export const USERS=[
 {name:'Riya Kumari',email:'participant@hackverse.com',password:'password123',role:'participant',college:'Geeta University'},
 {name:'Admin Desk',email:'admin@hackverse.com',password:'admin123',role:'admin'},
 {name:'Dr. Meera Nair',email:'judge@hackverse.com',password:'judge123',role:'judge'}];
export const SUBS=[['Team Nova','Crop-scan vision app',41],['Pixel Forge','Offline UPI ledger',37],['Byte Bandits','Rural clinic queue',33],
 ['Stack Overflowers','Campus carbon meter',null],['Null Pointers','Syllabus remixer',null],['Git Happens','Bus-route mind map',29]]
 .map(([team,project,score],i)=>({id:'s'+(i+1),team,project,hack:HACKS[i].name,score,feedback:'',status:score?'Evaluated':'Under review'}));
export const WINNERS=[['Team Nova','Neon Relay 2025'],['Pixel Forge','Ledger Lab 2025'],['Byte Bandits','Pulsehack 2025']];
export const CHALLENGES=['AI','Fintech','Web3','Healthcare'];
export const money=n=>'₹'+n.toLocaleString('en-IN');

const N=['Aarav Singh','Neha Gupta','Rohan Mehta','Ishita Verma','Kabir Malhotra','Ananya Rao','Vikram Joshi','Sneha Iyer','Arjun Nair','Pooja Sharma','Dev Patel','Meera Kapoor','Karan Bhatia','Tanya Arora','Yash Chauhan'];
export const PEOPLE=N.map((name,i)=>({id:'p'+i,name,email:name.split(' ')[0].toLowerCase()+'@geeta.edu',college:['Geeta University','NIT Kurukshetra','DTU Delhi','IIIT Sonepat'][i%4],hacks:1+i%4,team:['Nova','Pixel Forge','Byte Bandits','Null Pointers','Git Happens'][i%5],status:i%7===6?'Suspended':'Active'}));
export const TEAMS=['Team Nova','Pixel Forge','Byte Bandits','Null Pointers','Git Happens'].map((name,i)=>({id:'T-10'+(40+i),name,members:PEOPLE.slice(i*3,i*3+3).map(p=>p.name),hack:HACKS[i].name,status:i<3?'Submitted':'Building'}));
export const JUDGES=[['Dr. Meera Nair','AI and data'],['Rahul Khanna','Fintech'],['Sana Qureshi','Web3'],['Dr. Alok Tiwari','Healthcare'],['Priya Menon','Design'],['Jatin Arora','Open source']].map(([name,exp],i)=>({id:'j'+i,name,email:name.split(' ').pop().toLowerCase()+'@hackverse.com',exp,hacks:[HACKS[i].name]}));
export const CHALL=[['AI for farmers','AI'],['UPI for the offline','Fintech'],['Wallets without seed phrases','Web3'],['Clinic queue killer','Healthcare'],['Carbon meter for campuses','Climate'],['Syllabus remixer','Education'],['Bus-route brain','Smart cities'],['First-PR finder','Open source'],['Voice-first banking','Fintech'],['Medicine reminder','Healthcare']];
export const SCHED=[['Nov 10, 9:00','Opening ceremony and theme reveal'],['Nov 10, 11:00','Team formation hour'],['Nov 10, 12:00','Hacking begins'],['Nov 11, 15:00','Mentor check-ins'],['Nov 12, 10:00','Submissions close'],['Nov 12, 14:00','Final demos to judges'],['Nov 12, 18:00','Winners announced']];
export const STEPS=[['Discover','Browse open hackathons and pick a theme.'],['Register','Create an account and join in one click.'],['Build','Form a team and ship your idea.'],['Submit','Share your repo and demo link.'],['Get evaluated','Judges score five criteria out of ten.'],['Win','Prizes, certificates and bragging rights.']];
