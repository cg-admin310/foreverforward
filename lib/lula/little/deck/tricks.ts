// Spot the Trick: ten things that could land on a kid's screen. Some are fine.

export interface TrickCase {
  name: string;
  where: string;
  who: string;
  lines: { t: string; /** Why this part is a giveaway. */ why?: string }[];
  trick: boolean;
  /** What to do about it. */
  move: string;
}
export const TRICKS: TrickCase[] = [
  { name: "Free coins", where: "Pop-up in a game", who: "MEGA COINS GIVEAWAY", trick: true, lines: [
    { t: "You're our 1,000,000th player!", why: "Everybody who opens the page sees this. It isn't luck." },
    { t: "Claim 50,000 free coins." },
    { t: "Only 2 minutes left!", why: "A countdown is there to rush you, so you don't stop and think." },
    { t: "Type your game password to get them.", why: "A real game already knows it's you. It won't ask for your password in a pop-up." },
  ], move: "Close it. If you want to know if a giveaway is real, look inside the game's own menu with a grown-up." },
  { name: "Practice moved", where: "Message to your grown-up's phone", who: "Coach Dee", trick: false, lines: [
    { t: "Hi families! It's raining, so practice is in the gym today." },
    { t: "Same time, 4:30." },
    { t: "Bring water and indoor shoes." },
    { t: "Call me at the number on your sign-up sheet if you have questions." },
  ], move: "This one is fine. It doesn't rush you, ask for anything private or want you to tap a link. And there's a number you already have." },
  { name: "Locked out", where: "Email", who: "Acount Helper", trick: true, lines: [
    { t: "From: Acount Helper", why: "They spelled \"account\" wrong. Tricks often have small mistakes, but not all of them do." },
    { t: "Your school account will be deleted tonight.", why: "Scary news on purpose. When you're scared, you tap faster." },
    { t: "Tap here to keep it: school-login.win-prize.example", why: "Read the end of the address. This one goes to win-prize, not to your school." },
    { t: "Thank you for being a student." },
  ], move: "Don't tap it. Open your school's site the way you always do, or ask your teacher." },
  { name: "A friend needs help", where: "Chat", who: "jaylah_2", trick: true, lines: [
    { t: "hey its me, this is my new account", why: "Anybody can type \"it's me.\" The name is new, so you can't tell yet." },
    { t: "i got locked out of my old one" },
    { t: "can u send me the code that just came to your phone", why: "That code opens your account. Nobody else ever needs it, not even a friend." },
    { t: "dont tell anyone ok", why: "Somebody who wants a secret kept from your grown-ups is a big warning sign." },
  ], move: "Don't send the code. Ask your friend in person or on a call. Then tell a grown-up." },
  { name: "Library book", where: "Email to your grown-up", who: "City Library", trick: false, lines: [
    { t: "Hello! \"The Robot in Room 9\" is due on Friday." },
    { t: "You can renew it at the front desk or in the library app." },
    { t: "There's no late fee for kids' books." },
    { t: "See you soon!" },
  ], move: "This one is fine. It tells you something useful and lets you go to the library your own way." },
  { name: "The amazing photo", where: "A post everybody's sharing", who: "WowAnimals", trick: true, lines: [
    { t: "A shark swam up a flooded street in our city!" },
    { t: "In the photo, the street sign is squiggles instead of letters.", why: "Pictures made by a computer often get writing wrong. That's one clue, not proof, and the new ones are better at it." },
    { t: "No date, no street name, no photographer.", why: "Real news says where, when and who. This says none of it." },
    { t: "Share before they delete it!", why: "They want you to pass it on before you check it." },
  ], move: "Don't share it yet. Look for the same story from a news place your family trusts. If nobody else has it, it probably didn't happen." },
  { name: "The trade", where: "Chat in a game", who: "xX_Trader_Xx", trick: true, lines: [
    { t: "nice sword! ill trade you two rare ones for it" },
    { t: "you go first, then i send mine", why: "Once you go first, they can just leave. A fair trade happens at the same time, inside the game's own trade screen." },
    { t: "the trade screen is broken today", why: "They need you away from the part of the game that keeps trades fair." },
    { t: "hurry, somebody else wants it", why: "Rushing you again. Notice how often tricks do that?" },
  ], move: "Say no thanks. Use the trade screen or don't trade." },
  { name: "Update time", where: "Settings on your own tablet", who: "Settings", trick: false, lines: [
    { t: "An update is ready to install." },
    { t: "It fixes some problems and helps keep your tablet safe." },
    { t: "Install tonight, or remind me later." },
    { t: "You opened this from your own Settings app." },
  ], move: "This one is fine. You went to Settings yourself, and it lets you wait. Updates close holes that tricksters use. Check with your grown-up, then let it run." },
  { name: "The quiz", where: "A link in a video's comments", who: "Which Robot Are You?", trick: true, lines: [
    { t: "Answer five fun questions!" },
    { t: "What street did you grow up on?", why: "That could help a stranger find you, or guess the answer to a password question." },
    { t: "What was your first pet's name?", why: "Lots of accounts use this as a secret question. Now it isn't secret." },
    { t: "Enter your birthday to see your robot.", why: "A robot quiz doesn't need your birthday. Somebody is collecting it." },
  ], move: "Skip it. If a quiz wants facts about you that your friends would have to ask you for, it isn't really a quiz." },
  { name: "The voice", where: "A call to your home", who: "Sounds like your cousin", trick: true, lines: [
    { t: "It sounds just like your cousin.", why: "A computer can copy a voice from a short video. Sounding right isn't enough anymore." },
    { t: "They say they're in trouble and need gift cards.", why: "Nobody real fixes trouble with gift cards. Tricksters love them because the money can't come back." },
    { t: "They say to stay on the phone.", why: "They don't want you to hang up and check." },
    { t: "They don't know the name of your dog." },
  ], move: "Hang up and get a grown-up. Then call your cousin on the number you already have. Some families pick a secret word for this." },
];
