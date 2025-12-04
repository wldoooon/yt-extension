import type { PlasmoCSConfig } from "plasmo"
import {
  getSubtitles,
  getVideoDetails,
  type Subtitle,
  type VideoDetails
} from "youtube-caption-extractor"

export const config: PlasmoCSConfig = {
  matches: ["https://www.youtube.com/*"],
  run_at: "document_idle"
}

const logPrefix = "[Verba AI]"

const fetchSubtitles = async (videoID: string, lang = "en") => {
  try {
    const subtitles = await getSubtitles({ videoID, lang })
    console.log(logPrefix, `Fetched ${subtitles.length} subtitle segments`)
    return subtitles
  } catch (error) {
    console.error(logPrefix, "Error fetching subtitles", error)
    return []
  }
}

const fetchVideoDetails = async (videoID: string, lang = "en") => {
  try {
    const details = await getVideoDetails({ videoID, lang })
    console.log(logPrefix, "Video details", details)
    return details
  } catch (error) {
    console.error(logPrefix, "Error fetching video details", error)
    return null
  }
}

const printTranscript = (segments: Subtitle[]) => {
  console.group(`${logPrefix} Transcript (${segments.length} segments)`)
  for (const segment of segments.slice(0, 20)) {
    const start = parseFloat(segment.start ?? "0")
    const dur = parseFloat(segment.dur ?? "0")
    console.log(`[${start.toFixed(2)}s - ${(start + dur).toFixed(2)}s] ${segment.text}`)
  }
  if (segments.length > 20) {
    console.log("…", segments.length - 20, "more segments")
  }
  console.groupEnd()
}

const processCurrentVideo = async () => {
  const videoId = new URL(location.href).searchParams.get("v")
  if (!videoId) {
    console.log(logPrefix, "Not on a watch page, skipping")
    return
  }

  console.log(logPrefix, "Processing video", videoId)

  const preferredLang = navigator.language?.split("-")[0] ?? "en"

  const [subtitles, details] = await Promise.all([
    fetchSubtitles(videoId, preferredLang),
    fetchVideoDetails(videoId, preferredLang)
  ])

  if (!subtitles.length) {
    console.warn(logPrefix, "No subtitles available via extractor")
    return
  }

  if (details) {
    console.log(logPrefix, "Video", {
      title: details.title,
      descriptionPreview: details.description.slice(0, 80)
    })
  }

  printTranscript(subtitles)
}

const observeNavigation = () => {
  let previous = location.href
  const observer = new MutationObserver(() => {
    const current = location.href
    if (current === previous) return
    previous = current
    console.log(logPrefix, "Navigation detected, reloading transcript")
    setTimeout(processCurrentVideo, 1000)
  })
  observer.observe(document, { childList: true, subtree: true })
}

console.log(logPrefix, "Content script loaded (extractor mode)")
observeNavigation()
setTimeout(processCurrentVideo, 1000)
