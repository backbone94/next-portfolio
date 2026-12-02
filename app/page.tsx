import Image from 'next/image';
import Link from 'next/link';
import JsonLd from './components/JsonLd';
import JunFace from './components/JunFace';
import PixelSurface from './components/PixelSurface';
import robotStyles from './components/RobotGuide.module.css';
import { getProject, projects } from './content/projects';
import { ASK_PATH } from './content/site';
import styles from './PortfolioHome.module.css';

const leadProject = getProject('bgneye-jamsil') ?? projects[0];

export default function PortfolioHome() {
  const heroImage = leadProject.media.find(({ type }) => type === 'image');
  const leadHref = `/projects/${leadProject.slug}`;

  return (
    <div className={styles.home}>
      <JsonLd />
      <section className={styles.ask} aria-labelledby="ask-title">
        <Link href={ASK_PATH} aria-labelledby="ask-title" aria-describedby="ask-hook" className={styles.askLink}>
          <div>
            <h1 id="ask-title" className="font-bold">Jun에게 물어보기</h1>
            <p id="ask-hook">
              빌드 시간을 어떻게 <strong>20초에서 5초</strong>로 줄였을까요? Jun에게 프로젝트 뒷이야기를 물어보세요.
            </p>
            <span className={`${styles.askAction} font-bold`} aria-hidden="true">
              질문하기 <span className={styles.actionArrow}>↗</span>
            </span>
          </div>
          <span className={`${styles.askJun} ${robotStyles.artwork}`} aria-hidden="true">
            <JunFace />
          </span>
        </Link>
      </section>

      <section className={styles.hero} aria-labelledby="featured-title">
        <div className={styles.heroCopy}>
          <p className={`${styles.eyebrow} font-bold`}>대표 프로젝트</p>
          <h2 id="featured-title" className={`${styles.heroTitle} font-bold`}>{leadProject.title}</h2>
          <div className={styles.actions}>
            <Link href={leadHref} className={styles.primaryLink}>
              <PixelSurface size={4} className={`${styles.primary} font-bold`}>
                프로젝트 보기 <span className={styles.actionArrow} aria-hidden="true">↗</span>
              </PixelSurface>
            </Link>
          </div>
        </div>
        <figure className={styles.feature}>
          <Link href={leadHref} className={styles.featureLink} aria-label={`${leadProject.title} 상세 보기`}>
            <PixelSurface size={6} className={styles.featureImage}>
              {heroImage && <Image src={heroImage.src} alt={heroImage.alt} fill priority sizes="(max-width: 800px) 100vw, 62vw" />}
            </PixelSurface>
          </Link>
          <figcaption className={styles.featureCaption}>
            <span>{leadProject.summary}</span>
            <span className={`${styles.duration} font-bold`}>{leadProject.duration}</span>
          </figcaption>
        </figure>
      </section>

      <section id="projects" className={styles.projects} aria-labelledby="projects-title">
        <h2 id="projects-title" className={`${styles.sectionTitle} font-bold`}>프로젝트 더 보기</h2>
        <ul className={styles.projectGrid}>
          {projects.filter(project => project.slug !== leadProject.slug).map(project => {
            const thumbnail = project.media.find(({ type }) => type === 'image');
            return (
              <li key={project.slug}>
                <Link href={`/projects/${project.slug}`} className={styles.project}>
                  <PixelSurface size={4} className={styles.thumb} aria-hidden="true">
                    {thumbnail && (
                      <Image
                        src={thumbnail.src}
                        alt=""
                        fill
                        sizes="(min-width: 1224px) 374px, (min-width: 960px) 33vw, (min-width: 560px) 50vw, calc(100vw - 32px)"
                      />
                    )}
                  </PixelSurface>
                  <div className={styles.projectCopy}>
                    <h3>{project.title}</h3>
                    <p>{project.summary}</p>
                  </div>
                  <div className={`${styles.projectMeta} font-bold`}>
                    <span>{project.tags[0]}</span>
                    <span className={styles.projectYear}>{project.duration.slice(0, 4)}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
