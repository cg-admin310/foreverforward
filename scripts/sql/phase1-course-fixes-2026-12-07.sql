-- Phase 1 fixes (2026-12-07): instructor-led wording and "CompTIA Tech+" naming in the
-- courses' alignment (logic model, credential note), and the facilitator course's
-- sign-up steps (add learners by email or from the waiting list). Generated from
-- scripts/network-content. One transaction: every row must match, or nothing changes.
DO $$
DECLARE v_course uuid; n int;
BEGIN
  UPDATE net_courses SET alignment = $t${"credential":{"name":"CompTIA Tech+","note":"Introduces all six CompTIA Tech+ exam areas. It is not exam preparation on its own."},"frameworks":["techplus","cacte","cluster"],"logicModel":{"inputs":["The course: 6 chapters, taught in 6 weekly class sessions (about 7.5 hours of class time)","A trained facilitator (Forever Forward's free facilitator course)","A partner organization's space, devices and outreach","Forever Forward's learning network (free)"],"activities":["Weekly class sessions led by a trained facilitator or a Forever Forward instructor","Interactive 3D labs: take a laptop apart, map a home network, sort phishing messages, query a table, debug plain-English steps","Weekly missions at home with family: back up photos, lock down accounts, check the internet bill","Brotherhood circles: group discussion and a weekly check-in partner"],"outputs":["Number enrolled, by class","Hours of instruction attended (attendance log)","Number who completed, by class","Missions completed"],"outcomes":["By course end: skill gain from pre-test to post-test on the course objectives","By course end: passed the final exam; certificate issued","By course end: a written career, family and money plan (journal)","By course end: confidence and satisfaction (end-of-course survey)","30 to 90 days: enrolled in further training, for example a CompTIA Tech+ prep course or a Learning Network trade course","30 to 90 days: earned an industry credential (CompTIA Tech+, A+)","30 to 90 days: employed in an IT role, or promoted","30 to 90 days: brought another father into the program"]}}$t$::jsonb WHERE slug = 'father-forward-project';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'course father-forward-project: % rows', n; END IF;
  UPDATE net_courses SET alignment = $t${"credential":{"name":"CompTIA Tech+","note":"Introduces all six CompTIA Tech+ exam areas. It is not exam preparation on its own."},"frameworks":["techplus","cacte","iste","csta","cluster"],"logicModel":{"inputs":["The course: 7 chapters, taught in 7 class sessions (about 9.5 hours of class time)","A trained facilitator or mentor","A partner: a school, youth organization or after-school program","Guardian consent and youth safety settings"],"activities":["Gamified chapters with 3D labs and timed challenges","Missions at home: map your Wi-Fi, lock your accounts, test a chatbot","Group discussion and a safe, moderated member wall","Free tools to keep building after the course"],"outputs":["Number enrolled, by class and age band","Hours attended","Number who completed","Challenges completed"],"outcomes":["Skill gain on the course objectives, pre-test to post-test","Passed the final exam; certificate issued","My Future File: what they want to build next","Joined a next step: Future Tech Lab (16+), a school CTE class or a coding club","Took a technology class or built a project"]}}$t$::jsonb WHERE slug = 'tech-ready-youth';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'course tech-ready-youth: % rows', n; END IF;
  SELECT id INTO v_course FROM net_courses WHERE slug = 'leading-a-forever-forward-course';
  IF v_course IS NULL THEN RAISE EXCEPTION 'facilitator course not found'; END IF;
  UPDATE net_course_items SET body = $t$Open the course's **facilitator guide** from Manage > Courses. Every chapter has a 60-minute and a 90-minute plan, materials, talking points, discussion questions, what to ask after each lab, and notes on sensitive moments.

The week before:

- Create the class, then add your learners: paste their names and emails under **Add learners**, and each gets an email invitation. People on your waiting list show under **Classes**; use **Add to a class**. A join code only works for someone who already has an account.
- Check the room's Wi-Fi and open one 3D lab on the screen you'll project to.
- Print the chapter worksheet for anyone without a device.
- Read the sensitive notes for chapter 1.
- Ask who doesn't have an email address. Signing up needs one, so plan time in the first session to help them create a free email account. Coach while they type, and never type their password for them.
- If teens use school email accounts, some schools block outside emails and invites. Have them use a personal email with a parent's OK, or check with the school's IT first.$t$ WHERE course_id = v_course AND seed_key = 'session-before';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'session-before: % rows', n; END IF;
  UPDATE net_course_items SET checklist = $t$["Open the facilitator guide for your course and read chapter 1's plan","Create your class with dates and add your learners (paste names and emails, or add them from the waiting list)","Plan your sessions in the class's Sessions tab","Print the chapter 1 worksheet","Find out who your safeguarding lead is"]$t$::jsonb WHERE course_id = v_course AND seed_key = 'reports-mission';
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'reports-mission: % rows', n; END IF;
  SELECT count(*) INTO n FROM net_courses WHERE slug IN ('father-forward-project', 'tech-ready-youth') AND alignment::text ILIKE '%self-paced%';
  IF n > 0 THEN RAISE EXCEPTION 'self-paced still in % alignment rows', n; END IF;
  RAISE NOTICE 'Phase 1 course fixes applied';
END $$;
