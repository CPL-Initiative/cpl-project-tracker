const SRC_A = "Source: dashboard feed (the CPL Dashboard's own counts, same as the KPI cards), page data of Dec 4, 2026, 7:23 PM PT.";
const SRC_B = "Source: MAP student-level credit records of Dec 5, 2026, using the dashboard's rule (any credit with applied units above 0), with articulation counts from the current dashboard.";
const SRC_P = "Source: MAP student-level credit records of Dec 5, 2026, counting only credit applied to a CPL plan (a narrower rule than the dashboard's), with articulation counts from the current dashboard.";
const CAV_FEED = "The dashboard feed behind Tables 1, 2 and 7 shows 61,694 students, and MAP's student-level records show 62,465 under the same rule, within about 1% statewide, but college-level counts still differ and are not yet explained.";
const CAV_PLAN = "This table counts only credit applied to a CPL plan, which gives 48,825 students, while Tables 4 and 5 use the dashboard's wider rule and give 62,465. The 13,640 students in between are mostly military basic service credit with the status Needs Action, so do not set this table beside Tables 4 and 5.";
const CAV_DEFAULT = "Default Credit is a placeholder entry in MAP with no exhibit title or CPL type (an exhibit is the outside learning, such as an exam or a certificate, that a college gives credit for), and its meaning is still being confirmed.";
const CAV_WORKER = "The dashboard feed sends military, workforce and apprentice units for each college, but the worker (the nightly step that copies the feed into COBI) drops them, so the population unit columns read Not on file yet until it carries them.";
const PRIV = "<10 means fewer than 10 students, hidden for privacy; a dash beside it hides a figure that would let a reader work the small number out.";

export default function App() {
  const [t1, setT1] = useState("Students and units");
  const [t2, setT2] = useState("Students and units");
  const t2cols = t2 === "Students and units" ? C2A : t2 === "By population" ? C2B : C2C;
  return (
    <Page title="COBI dashboard tables: students first (mock)" summary="Mock for review. Figures come from the current dashboard data; caveats are marked." width="full">
      <Section id="top">
        <Band title="CPL students and units" lede="Window: August 8, 2026 (after the Pierce duplicate cleanup) to December 4, 2026. Not a year-over-year comparison." />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, marginTop: 12 }}>
          {TILES.map((t: TileData) => <Tile key={t.label} t={t} />)}
        </div>
        <Notes items={[
          { k: "note", t: "Source: dashboard feed, same figures as the KPI cards. Population groups overlap: Military 33,270 plus Workforce and other 28,540 is 61,810, against 61,694 students, because 116 students are in both, and Apprentice sits inside Workforce and other. Unit counts by population are today's totals, and earlier values are not stored, so their change shows a dash." },
          { k: "note", t: "Pierce did a big duplicate cleanup in August 2026, along with a new duplicate-handling system for batch-uploaded students. The window and every change on this page start on Aug 8, after it." },
        ]} />
        <div style={{ marginTop: 16 }}><TrendPanel /></div>
      </Section>

      <Section id="key">
        <Notes items={[
          { k: "note", t: "CPL is credit for prior learning. Applied units are units applied to a student's CPL plan (the current dashboard calls them Eligible Units); transcribed units are units posted to the student's transcript." },
          { k: "note", t: "Each table leads with students and units, then the articulation counts (credit recommendations, exhibits, courses and colleges, the supply of CPL opportunities)." },
          { k: "privacy", t: PRIV + " No table lists a student, a name or any staff detail." },
          { k: "note", t: "Column headers in blue sort the table. Calculation and source opens a short note on each table." },
        ]} />
      </Section>

      <Section id="t1">
        <Card num={1} title="KPI trends" source={SRC_A + " Daily snapshots since Aug 8, 2026."} calc="Today is the Dec 4, 2026 snapshot. Change columns compare it with the snapshot 1, 7 and 30 days earlier, with Oct 1 (start of the academic quarter) and with Aug 8, the start of the window. Per-student rows divide units by CPL students on the same day. Rows counting colleges or titles show the count change rather than a percent. Sparklines show the last 30 days.">
          <Tabs options={["Students and units", "Articulation supply"]} value={t1} onChange={setT1} />
          <DashTable cols={C1} rows={t1 === "Students and units" ? T1A : T1B} sortable={false} />
          <Notes items={[
            { k: "note", t: "Since Aug 8 replaces the old 1 year column, which read a dash on every row. Common exhibit titles and CCC common titles began Jul 9, 2026, so Aug 8 is their first window value." },
            { k: "note", t: "Applied and transcribed units dipped on Aug 28 with no dip in students; the cause is unknown. The trend panel above marks it." },
            { k: "note", t: "Units for military, workforce and apprentice students are not stored day by day yet, so they have no rows here." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t2">
        <Card num={2} title="College activity" source={SRC_A + " 116 colleges, in order of students."} calc="One row per college from the dashboard feed. Per student divides units by the college's students. Transcribed share is transcribed units as a share of applied units. Tier: Leading colleges meet at least 3 of 5 marks (500+ students, 3,000+ applied units, 5+ applied units per student, 25%+ transcribed share, 3+ transcribed units per student). Veterans are veterans reported to the state student data system; JST students have a Joint Services Transcript (the military's record of training) in MAP; a Veteran Star college has JST students equal to 75% or more of its veterans.">
          <Tabs options={["Students and units", "By population", "Articulations and savings"]} value={t2} onChange={setT2} />
          <DashTable cols={t2cols} rows={T2} maxHeight={532} />
          <Notes items={[
            { k: "privacy", t: "Six colleges have 1 to 9 students: Santa Monica, Los Angeles Southwest, Mendocino, MiraCosta, Imperial Valley and Marin. Their students show <10 and their units, savings and population figures are hidden. Zero is shown as 0." },
            { k: "privacy", t: "By population: where one population is under 10, the other main population shows a dash, since it could be subtracted from the college's students." },
            { k: "caveat", t: CAV_WORKER },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t3">
        <Card num={3} title="CCC Collaborative and local exhibits" source={SRC_P} calc="Student credit is matched to its exhibit, then to the exhibit's type: Local (one college's own articulation), CCC Collaborative (statewide faculty workgroup articulation), Industry or Other. Credit that matches no articulated exhibit has its own row so the table adds up. Articulation columns are the current dashboard's counts.">
          <DashTable cols={C3} rows={T3} total={T3T} />
          <Notes items={[
            { k: "note", t: "A student with credit in more than one category counts in each row, so the rows add to more than the total row, which counts each student once." },
            { k: "note", t: "The current dashboard counts Industry and Other articulations together, so the Other row reads With Industry." },
            { k: "caveat", t: CAV_PLAN },
            { k: "caveat", t: CAV_DEFAULT + " It holds 16,320 of the 20,851 students in the not matched row." },
          ]} />
        </Card>
      </Section>

      <Section id="t4">
        <Card num={4} title="CPL type" source={SRC_B} calc="Student credit is matched to its exhibit's CPL type, using the same type rules as the published college credit summary. Transcribed share is transcribed units as a share of applied units. Figures are for all colleges and catalog years, as of Dec 5, 2026.">
          <DashTable cols={C4} rows={T4} total={T4T} />
          <Notes items={[
            { k: "note", t: "A student with more than one CPL type counts in each row, so the student column does not add to the total row, which counts each student once." },
            { k: "note", t: "History by type is not stored yet, so this table has no change columns." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t5">
        <Card num={5} title="Mode of learning" source={SRC_B} calc="Student credit is matched to its exhibit's mode of learning; each exhibit has exactly one mode. Credit that matches no exhibit in the exhibit list has its own row, Unmatched. Articulation columns are the current dashboard's counts.">
          <DashTable cols={C5} rows={T5} total={T5T} />
          <Notes items={[
            { k: "note", t: "Unmatched is 41.0% of applied units (34,505 students, 179,720 units), on credit whose exhibit is not in the exhibit list." },
            { k: "note", t: "Military training shows only 16 students because most military exhibits are not in the exhibit list this table matches against; Table 4 has the fuller military count." },
            { k: "note", t: "Justice-involved learning reads Not on file yet because the Dec 5 student read listed no figure for it." },
            { k: "caveat", t: CAV_FEED },
            { k: "caveat", t: "The Unmatched row includes Default Credit, a placeholder entry in MAP with no exhibit title or CPL type, whose meaning is still being confirmed." },
          ]} />
        </Card>
      </Section>

      <Section id="t6">
        <Card num={6} title="CCC discipline" source={SRC_P + " Discipline is known for 32% of applied units (110,855 of 347,383)."} calc="Student credit carries no discipline, so it is matched through its exhibit's discipline. 38% of applied units sit on exhibits with no discipline, 26% match no articulated exhibit and 5% sit on exhibits with more than one discipline. A truer path traces each credit to the college course it lands in and that course's discipline.">
          <DashTable cols={C6} rows={T6} />
          <Notes items={[
            { k: "note", t: "Recommended: hold this table until student credit can be traced to the college course and its discipline." },
            { k: "note", t: "Transcribed figures by discipline, and students for the smaller disciplines, were not part of the Dec 5 read, so they read Not on file yet." },
            { k: "privacy", t: "Education and Commercial Services transcribed cells are under 10 students and show <10." },
            { k: "caveat", t: CAV_PLAN },
          ]} />
        </Card>
      </Section>

      <Section id="t7">
        <Card num={7} title="Colleges, articulations and students" source={SRC_A + " 103 colleges with articulations, in order of students."} calc="Students and units come from the dashboard feed, as in Table 2. Articulation columns are the current dashboard's counts by college: credit recommendations, exhibits, disciplines, CCC Collaborative credit recommendations and industry certifications.">
          <DashTable cols={C7} rows={T7} maxHeight={532} />
          <Notes items={[
            { k: "note", t: "Recommended: fold this table into Table 2, since both list colleges. Ranked by articulations, American River leads with 1,551 credit recommendations and 57 students; ranked by students, San Diego City leads with 6,787." },
            { k: "privacy", t: "Santa Monica, Marin, Mendocino and Los Angeles Southwest have 1 to 9 students: students show <10 and units are hidden." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t8">
        <Card num={8} title="Top exhibits by students" source={SRC_P} calc="Student credit grouped by exhibit title, all colleges, ranked by students with applied units. The six rows shown are the ones in the Dec 5 read.">
          <DashTable cols={C8} rows={T8} />
          <Notes items={[
            { k: "note", t: "The top AP exhibits show thousands of students with applied units and none with transcribed units: the gap between applied and real transcript units." },
            { k: "note", t: "Discipline, credit recs and courses read Not on file yet because these exhibit titles do not yet match the titles in the dashboard's articulation list. A zero is shown as 0; it names no student." },
            { k: "caveat", t: CAV_PLAN },
            { k: "caveat", t: CAV_DEFAULT + " It holds 16,320 students and 50,121 applied units here." },
          ]} />
        </Card>
      </Section>

      <Section id="t9">
        <Card num={9} title="Unified courses" source="Source: current dashboard articulations by unified course (a course identity shared across colleges); top 15 of 50 by adoption leverage." calc="Earned articulations grouped by unified course: C-ID (the statewide course numbering) where the course has one, otherwise a course identity COBI assigns. Colleges earned counts colleges that give credit for it. Adoption leverage counts peer colleges that teach the same course but do not yet give credit for it.">
          <DashTable cols={C9} rows={T9} />
          <Notes items={[
            { k: "note", t: "This table counts opportunities, not students. Student credit names the college course only as free text, so students cannot yet be matched to a unified course; Table 8 has students by exhibit." },
            { k: "note", t: "The Water Treatment I row carries a Cisco Networking credit recommendation in the current data; it is shown as recorded." },
          ]} />
        </Card>
      </Section>
    </Page>
  );
}
