// 9th grade spelling, 36 weeks: rules that hold, word parts that carry meaning,
// and the words people miss most. Each line: word | common miss | meaning.

import { hard } from "./content";

export const SPELLING_9 = [
  hard("i before e", "I before e, except after c, or when it says /ay/ as in neighbor. Weird is weird. It breaks the rule.", `
believe|beleive|to think something is true
receive|recieve|to get something
achieve|acheive|to reach a goal
weird|wierd|strange
neighbor|nieghbor|a person who lives near you
ceiling|cieling|the top of a room
relief|releif|the good feeling when worry ends
deceive|decieve|to trick somebody`),
  hard("Double it or not", "If the last part is stressed and ends in one vowel and one letter, double the last letter: occur, occurred. If not, don't: open, opened.", `
occurred|occured|happened
beginning|begining|the start
committed|commited|promised, or did
referred|refered|sent to, or mentioned
preferred|prefered|liked better
opening|openning|a gap, or the start
benefited|benifitted|was helped
controlled|controled|was in charge of`),
  hard("Drop the e, or keep it", "Drop a quiet e before an ending that starts with a vowel: hoping. Keep it before a consonant: hopeful. Keep it in noticeable, so the c stays soft.", `
writing|writting|putting words on paper
noticeable|noticable|easy to see
arguing|argueing|disagreeing out loud
definitely|definately|for sure
sincerely|sincerly|honestly
changeable|changable|likely to change
desirable|desireable|worth wanting
extremely|extremly|very, very`),
  hard("-able or -ible", "If you can hear a whole word first, it's usually -able: depend, dependable. If not, it's often -ible: poss, possible.", `
possible|possable|able to happen
responsible|responsable|in charge, or to blame
comfortable|comfterble|feeling at ease
available|availible|free, or ready to use
terrible|terrable|very bad
reasonable|reasonible|fair and sensible
visible|visable|able to be seen
dependable|dependible|able to be counted on`),
  hard("-ance or -ence", "There's no perfect rule here. Link it to a cousin you can hear: confident, confidence. Important, importance.", `
confidence|confidance|belief in yourself
difference|differance|how two things aren't the same
importance|importence|how much something matters
attendance|attendence|being there
experience|experiance|something you've lived through
audience|audiance|the people watching
performance|performence|a show, or how well you did
independence|independance|freedom`),
  hard("Words people miss most", "Find the trap in each one and say it on purpose. Sep-A-rate. There's a rat in separate.", `
separate|seperate|apart
necessary|neccessary|needed
tomorrow|tommorow|the day after today
surprise|suprise|something you didn't expect
probably|probly|most likely
different|diffrent|not the same
restaurant|restaraunt|a place to eat
embarrass|embarass|to make somebody feel awkward`),
  hard("Sounds like /shun/", "Most are -tion. After l, n or r it can be -sion, like tension. When you hear /zhun/, as in vision, it's -sion.", `
decision|desicion|a choice
attention|attension|care and focus
permission|permition|being allowed
education|educasion|learning
confusion|confution|not understanding
position|possition|a place or a job
discussion|discusion|a talk about something
direction|direcsion|the way to go`),
  hard("-cial or -tial", "After a vowel, it's often -cial: social. After a consonant, it's often -tial: partial. Financial breaks the rule.", `
special|speshal|not ordinary
social|sotial|having to do with people
official|offishal|approved by someone in charge
partial|parcial|only part
essential|essencial|needed
financial|finantial|having to do with money
initial|inicial|first
potential|potencial|what could be`),
  hard("Roots: spect, dict, port", "Spect means look. Dict means say. Port means carry. Know the root and half the word is done.", `
inspect|inspekt|to look at closely
spectator|spectater|a person who watches
predict|predickt|to say what will happen
dictionary|dictionery|a book of word meanings
transport|transpourt|to carry across
portable|portible|easy to carry
contradict|contridict|to say the opposite
respect|respeckt|to look up to`),
  hard("Roots: scrib, ject, struct", "Scrib and script mean write. Ject means throw. Struct means build.", `
describe|discribe|to tell about
prescription|perscription|a doctor's written order
project|projeckt|a plan you carry out
reject|rejeckt|to say no to
structure|strucher|something built
instruction|instrution|a direction
subscribe|subscibe|to sign up
construct|constuct|to build`),
  hard("Greek parts", "Bio is life. Graph is write. Tele is far. Photo is light. Ph almost always says /f/ in these.", `
biology|biolagy|the study of life
biography|biografy|the story of a life
telephone|telaphone|a tool for talking far away
photograph|photagraph|a picture made with light
paragraph|paragragh|a group of sentences
geography|geographey|the study of places
atmosphere|atmosfere|the air around a planet
philosophy|filosophy|the study of big questions`),
  hard("Not: in-, im-, il-, ir-", "In- changes to match the next letter. That's why some have a double: illegal, irregular, immature.", `
illegal|ilegal|against the law
irregular|iregular|not even or usual
immature|imature|not grown up
impossible|inpossible|not able to happen
invisible|invisable|not able to be seen
incorrect|incorect|wrong
irresponsible|iresponsible|careless
illogical|ilogical|not making sense`),
  hard("Quiet letters", "The letter you can't hear often shows where the word came from. Say it the silly way in your head: Wed-nes-day.", `
Wednesday|Wensday|the day after Tuesday
February|Febuary|the second month
government|goverment|the group that runs a country
environment|enviroment|the world around us
knowledge|knowlege|what you know
muscle|muscel|what moves your body
column|colum|a tall post, or a row going down
rhythm|rythm|a pattern of beats`),
  hard("Words that sound alike", "Sound won't help, so meaning has to. A principal is your pal. A principle is a rule.", `
principal|prinsipal|the head of a school
principle|prinsiple|a rule you live by
weather|wheather|rain, sun or snow
whether|wether|if
stationary|stationairy|not moving
effect|efect|a result
affect|afect|to change something
aisle|aile|the space between rows`),
  hard("Double trouble", "These have doubles where you don't expect them. Accommodate has room for two c's and two m's.", `
accommodate|accomodate|to make room for
possession|posession|something you own
occasion|occassion|a special time
recommend|reccomend|to say something is good
success|succes|doing what you set out to do
address|adress|where someone lives
committee|commitee|a group with a job to do
parallel|paralel|side by side, never touching`),
  hard("Only one, please", "And these tempt you to add a double that isn't there.", `
across|accross|from one side to the other
until|untill|up to the time of
always|allways|every time
professor|proffessor|a college teacher
omitted|ommitted|left out
apology|appology|saying sorry
harass|harrass|to bother again and again
career|carreer|your life's work`),
  hard("-ly endings", "Add -ly to the whole word. Final, finally. Real, really. If it ends in -ic, add -ally: basically.", `
finally|finaly|at last
really|realy|truly
usually|usualy|most of the time
basically|basicly|in the main way
accidentally|accidently|not on purpose
immediately|immediatly|right now
completely|completly|all the way
especially|especialy|more than others`),
  hard("y to i", "If a letter and y end the word, change y to i before most endings: happy, happiness. Keep it before -ing: studying.", `
happiness|happyness|joy
business|buisness|a company, or work
loneliness|lonelyness|feeling alone
studying|studing|learning on purpose
easily|easyly|without trouble
carried|carryed|held and moved
beautiful|beutiful|lovely to look at
laziness|lazyness|not wanting to work`),
  hard("School words", "You'll see these in directions. Spell them right in your answer, too.", `
analyze|analize|to look at closely, part by part
summarize|sumarize|to tell the main points
evidence|evidance|facts that show something is true
argument|arguement|reasons for a side
sentence|sentance|a full thought in words
grammar|grammer|the rules of a language
conclusion|conclution|the end, or what you decide
opinion|oppinion|what somebody thinks`),
  hard("Science words", "Break them apart: tem, per, a, ture. Say each part as you write it.", `
temperature|temperture|how hot or cold
experiment|experament|a test of an idea
hypothesis|hypothisis|a guess you can test
molecule|molecual|a tiny group of atoms
laboratory|labratory|a place for experiments
gravity|gravaty|the pull toward Earth
species|speices|a kind of living thing
nucleus|nucleas|the center of a cell or an atom`),
  hard("Math words", "Many come from parts you know. Equi is equal. Quad is four. Tri is three.", `
equation|equasion|a math sentence with an equals sign
variable|varible|a letter that stands for a number
multiply|multipy|to add in equal groups
denominator|denomenator|the bottom of a fraction
perimeter|perimiter|the distance around
quotient|quotiant|the answer when you divide
triangle|triangel|a shape with three sides
estimate|estamate|a careful guess`),
  hard("History words", "Look for the small word inside. Govern is in government. Revolt is hiding in revolution.", `
revolution|revalution|a big, sudden change
constitution|constatution|the plan for a government
democracy|democrasy|rule by the people
citizen|citizan|a member of a country
amendment|ammendment|a change to a law
immigrant|imigrant|someone who moves to a new country
territory|teritory|land that belongs to someone
century|sentury|a hundred years`),
  hard("Job words", "These show up on applications. A clean application gets read.", `
application|aplication|a form you fill out to ask for something
interview|inteview|a meeting with questions
schedule|schedual|a plan of times
reference|refrence|someone who'll speak for you
employee|employe|a person who works for pay
manager|maneger|a person who runs a team
salary|salery|pay for a year of work
resume|rezume|a page about your work and skills`),
  hard("Money words", "Slow down on the quiet parts. Mortgage has a t you can't hear. Receipt has a p.", `
receipt|reciept|a paper that shows what you paid
budget|budjet|a plan for your money
interest|intrest|the cost of borrowing
balance|balence|what's left in the account
deposit|deposite|to put money in
mortgage|morgage|a loan for a home
purchase|purchace|to buy
expense|expence|something you have to pay for`),
  hard("From French", "These kept their French spelling. Listen for the surprise and learn it by sight.", `
bouquet|boquet|a bunch of flowers
unique|uneek|one of a kind
technique|techneek|a way of doing something
antique|anteek|something old and worth keeping
ballet|ballay|a kind of dance
chauffeur|shofer|a hired driver
silhouette|silouette|a dark outline
fatigue|fateeg|being very tired`),
  hard("c, s or sc", "When /s/ comes before e or i, it may be c or sc. Scene and science need both.", `
scene|sceen|part of a play or movie
science|sciense|the study of the natural world
conscience|concience|your sense of right and wrong
fascinate|facinate|to hold your interest
discipline|disipline|training, or self-control
absence|absense|being away
license|lisense|a card that says you're allowed
exercise|excercise|moving to stay healthy`),
  hard("-ary, -ery, -ory", "Say the base word first. Bake, bakery. Imagine, imaginary.", `
library|libary|a place to borrow books
ordinary|ordinery|not special
discovery|discovary|something newly found
category|catagory|a group of like things
bakery|bakary|a place that sells bread
memory|memery|something you remember
secretary|secratary|a person who runs an office
temporary|temperary|only for a while`),
  hard("-ous words", "Full of. Courage, courageous. Keep the e after g, so it stays soft. Change y to i: various.", `
courageous|couragous|brave
nervous|nervus|worried
serious|serius|not joking
various|varius|many kinds of
dangerous|dangerus|likely to hurt you
jealous|jelous|wanting what someone has
enormous|enormus|very big
mysterious|misterious|hard to explain`),
  hard("-er, -or, -ar", "People who do things are often -er or -or. After -ate, use -or: create, creator.", `
creator|creater|a person who makes something
calendar|calender|a chart of days
similar|similer|almost the same
visitor|visiter|a guest
character|charactor|a person in a story
familiar|familier|known to you
editor|editer|a person who fixes writing
popular|populer|liked by many`),
  hard("ough and augh", "Same letters, many sounds. Learn them in pairs: though, through, thorough.", `
through|throgh|in one side and out the other
thorough|thurough|careful and complete
although|althogh|even if
enough|enuff|as much as you need
daughter|dauhgter|a girl child
caught|cought|got hold of
thought|thout|an idea
drought|drout|a long time with no rain`),
  hard("Contractions and owners", "The mark takes the place of missing letters. Should've is should have, never should of.", `
should've|shouldv'e|should have
couldn't|could'nt|could not
you're|youre|you are
they're|theyre|they are
it's|its'|it is
we've|weve|we have
doesn't|dosen't|does not
who's|whos|who is`),
  hard("Long ones, part by part", "Clap it, then write one part at a time. Op, por, tu, ni, ty.", `
opportunity|oppurtunity|a good chance
imagination|imaganation|making pictures in your mind
communicate|comunicate|to share ideas
appreciate|apreciate|to be thankful for
encouragement|encouragment|words that help you keep going
organization|organisasion|a group with a purpose
participate|particapate|to take part
investigate|investagate|to look into`),
  hard("Body and health", "These matter on forms. Ask, check, and write it once.", `
medicine|medecine|something that treats an illness
emergency|emergancy|something serious that needs help now
stomach|stomache|where your food goes
vegetable|vegtable|a plant you eat
breathe|breethe|to take in air
allergic|alergic|made sick by something
ambulance|ambulence|a van that takes people to a hospital
anxiety|anxietey|strong worry`),
  hard("Tech words", "You'll type these more than you'll say them.", `
algorithm|algorythm|steps a computer follows
privacy|privicy|keeping things to yourself
website|websight|pages on the internet
security|securaty|being safe
database|databaise|stored information
technology|technolagy|tools people invent
download|downlode|to copy from the internet
password|pasword|a secret word that lets you in`),
  hard("Words for arguing well", "Use them in your next paper. They join one thought to another.", `
therefore|therfore|for that reason
however|howevr|but
furthermore|futhermore|also
nevertheless|neverthless|even so
consequently|consequantly|as a result
according|acording|as said by
persuade|pursuade|to talk someone into
opponent|oponent|the other side`),
  hard("The hard mix", "Old traps, all in one place. Take your time and find each one.", `
maintenance|maintainance|keeping something in good shape
privilege|priviledge|a special right
guarantee|garantee|a firm promise
conscious|concious|awake and aware
questionnaire|questionaire|a list of questions
perseverance|perseverence|sticking with it
acquire|aquire|to get
foreign|foriegn|from another country`),
];
