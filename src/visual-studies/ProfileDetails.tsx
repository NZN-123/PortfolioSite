import { StudyChoice, useStudyChoice } from './StudyChoice';
import { SkillMotion } from './SkillMotion';
import { SkillLaptopAuto, SkillLaptopScroll } from './SkillLaptop';
import { portfolioResume } from './portfolioResume';
import { ProfileHistory } from './ProfileHistory';
import './profile-details.css';
import './profile-history-studies.css';

const skillCategories = ['디자인', '개발', '커뮤니케이션'] as const;
// Initial display order for the study. The owner's usage order can be filled in later.
const tools = [
  { name: 'Figma', icon: 'figma', category: '디자인' },
  { name: 'Photoshop', icon: 'photoshop', category: '디자인' },
  { name: 'Notion', icon: 'notion', category: '커뮤니케이션' },
  { name: 'HTML', icon: 'html5', category: '개발' },
  { name: 'CSS', icon: 'css3', category: '개발' },
  { name: 'Slack', icon: 'slack', category: '커뮤니케이션' },
  { name: 'Java', icon: 'java', category: '개발' },
];

const skillDemos = {
  디자인: {
    kind: 'design',
    title: '중요한 정보에 먼저 시선이 닿도록',
    description: '배치와 간격을 조율해 화면을 처음 보는 사람도 어디부터 읽을지 알 수 있게 합니다.',
  },
  개발: {
    kind: 'code',
    title: '화면을 직접 움직여 보며 다듬기',
    description: '브라우저에서 동작을 확인하며 여러 화면 크기에서 디자인 의도가 잘 전달되는지 살핍니다.',
  },
  커뮤니케이션: {
    kind: 'review',
    title: '피드백을 다음 작업으로 연결하기',
    description: '무엇을 왜 바꾸는지 남겨 팀이 수정의 맥락과 다음 할 일을 함께 이해하게 합니다.',
  },
} as const;

const laptopSteps = skillCategories.map(category => ({
  kind: skillDemos[category].kind,
  tools: tools.filter(tool => tool.category === category).map(tool => tool.name),
}));
const resumeLaptopSteps = laptopSteps.map(({ kind }) => ({ kind, tools: portfolioResume.tools[kind] }));

function ToolList({ entries }: { entries: typeof tools }) {
  return <ul className="profile-tool-list">
    {entries.map(tool => <li key={tool.icon}>
      <img src={'/assets/tool-icons/' + tool.icon + '.svg'} width="36" height="36" alt="" />
      <span lang="en">{tool.name}</span>
    </li>)}
  </ul>;
}

export function ProfileDetails({ confirmed }: { confirmed: boolean }) {
  const [skills, setSkills] = useStudyChoice('skills',
    ['cards', 'motion-only', 'grouped', 'grid', 'laptop-scroll', 'laptop-auto'] as const, 'cards', 'profile-skills');
  const [theme, setTheme] = useStudyChoice('skillTheme', ['light', 'dark'] as const, 'light', 'profile-skills');
  const [transition, setTransition] = useStudyChoice('skillTransition', ['dock', 'tabs', 'windows'] as const, 'windows', 'profile-skills');
  const [reviewMode, setReviewMode] = useStudyChoice('skillReview', ['comments', 'checklist'] as const, 'comments', 'profile-skills');
  const motion = skills === 'cards' || skills === 'motion-only';
  const laptop = skills === 'laptop-scroll' || skills === 'laptop-auto';
  return <>
    <section className="profile-detail" id="profile-skills" aria-labelledby="profile-skills-title">
      <header className={confirmed ? 'profile-detail-head' : 'profile-detail-head profile-skills-head'}>
        <h3 id="profile-skills-title">스킬</h3>
        {!confirmed && <>
          <StudyChoice name="skills" label="스킬 보기 방식" selected={skills} select={setSkills}
            options={[[ 'cards', '설명 포함' ], [ 'motion-only', '장면만' ], [ 'grouped', '분야별' ], [ 'grid', '한눈에 보기' ],
              [ 'laptop-scroll', '맥북 · 스크롤' ], [ 'laptop-auto', '맥북 · 자동재생' ]]} />
          {(motion || laptop) && <div className="profile-skill-theme">
            <StudyChoice name="skillTheme" label="스킬 데모 테마" selected={theme} select={setTheme}
              options={[[ 'light', '라이트' ], [ 'dark', '다크' ]]} />
          </div>}
          {skills === 'laptop-scroll' && <div className="profile-skill-studies">
            <div className="profile-skill-transition">
              <span aria-hidden="true">장면 전환</span>
              <StudyChoice name="skillTransition" label="맥북 장면 전환 시안" selected={transition} select={setTransition}
                options={[[ 'dock', '하단 독' ], [ 'tabs', '상단 탭' ], [ 'windows', '창 전환' ]]} />
            </div>
            <div className="profile-skill-transition">
              <span aria-hidden="true">소통 장면</span>
              <StudyChoice name="skillReview" label="소통 장면 시안" selected={reviewMode} select={setReviewMode}
                options={[[ 'comments', '코멘트' ], [ 'checklist', '체크리스트' ]]} />
            </div>
          </div>}
        </>}
      </header>
      {confirmed || skills === 'laptop-scroll' ? <SkillLaptopScroll steps={confirmed ? resumeLaptopSteps : laptopSteps}
        theme={confirmed ? 'light' : theme} transition={confirmed ? 'windows' : transition}
        reviewMode={confirmed ? 'checklist' : reviewMode}
        copyVersion={confirmed ? 'updated' : 'original'} motionVersion={confirmed ? 'updated' : 'original'} />
        : skills === 'laptop-auto' ? <SkillLaptopAuto steps={laptopSteps} theme={theme} />
        : motion ? <ul className="skill-motion-grid" data-theme={theme}>
        {skillCategories.map((category, index) => {
          const { kind, title, description } = skillDemos[category];
          const names = laptopSteps[index].tools;
          return <li key={category}>
            <SkillMotion kind={kind} label={category} tools={names} />
            {skills === 'cards' && <div className="skill-motion-caption">
              <h4>{title}</h4>
              <p>{description}</p>
            </div>}
          </li>;
        })}
      </ul> : <div className="profile-tool-layout" data-layout={skills}>
        {skills === 'grid' ? <ToolList entries={tools} /> : skillCategories.map(category => <div key={category}>
          <h4>{category}</h4><ToolList entries={tools.filter(tool => tool.category === category)} />
        </div>)}
      </div>}
    </section>
    <ProfileHistory confirmed={confirmed} />
  </>;
}
