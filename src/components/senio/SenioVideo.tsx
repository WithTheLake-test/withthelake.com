import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import type { SenioContent } from "@/lib/cms/types";

/**
 * 현장 운영 영상. SENIO 페이지(적용 가능 기관 위)와 메인(SENIO 카드 아래)에 들어가며, 소리 없이 자동 재생됩니다
 * (브라우저는 음소거일 때만 자동 재생을 허용).
 * youtubeId 가 없으면 그리지 않습니다.
 */
export default function SenioVideo({
  data,
  joinWith,
  wide = false,
}: {
  data: SenioContent["video"];
  /** 같은 배경의 앞/뒤 섹션과 이어 붙일 때, 맞닿는 쪽 여백을 없앱니다. */
  joinWith?: "previous" | "next";
  wide?: boolean;
}) {
  if (!data.youtubeId) return null;
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(data.youtubeId)}?autoplay=1&mute=1&cc_load_policy=0&iv_load_policy=3&rel=0&modestbranding=1&playsinline=1`;

  return (
    // 이웃 섹션과 같은 배경(bg-cream)으로 이어 붙여 한 흐름으로 보이게 합니다.
    <section
      className="section bg-cream"
      style={joinWith === "next" ? { paddingBottom: 0 } : joinWith === "previous" ? { paddingTop: 0 } : undefined}
    >
      <Container size={wide ? "wide" : undefined}>
        <SectionHeading eyebrow={data.eyebrow} title={data.title} lead={data.lead || undefined} />

        <Reveal delay={100} className="mt-12 overflow-hidden rounded-[20px] bg-black shadow-sm">
          <div className="relative aspect-video w-full">
            <iframe
              className="absolute inset-0 h-full w-full"
              src={src}
              title={data.videoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </Reveal>

        {data.caseText && (
          <p className="t-body mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            {data.caseLabel && (
              <span className="rounded-full bg-primary-soft px-3 py-1 text-[14px] font-bold text-primary">{data.caseLabel}</span>
            )}
            <span>{data.caseText}</span>
          </p>
        )}
      </Container>
    </section>
  );
}
