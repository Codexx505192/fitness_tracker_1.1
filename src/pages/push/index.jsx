import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import styles from './PushupCounter.module.css'

function calculateAngle(a, b, c) {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)
  let angle = Math.abs((radians * 180.0) / Math.PI)
  if (angle > 180.0) {
    angle = 360 - angle
  }
  return angle
}

export default function PushPage() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const landmarkerRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const rafRef = useRef(null)
  const drawRafRef = useRef(null)

  const stageRef = useRef('up')
  const lastCountTimeRef = useRef(0)
  const latestHudRef = useRef({ count: 0, angle: 180, stage: 'up' })

  const [count, setCount] = useState(0)
  const [angle, setAngle] = useState(180)
  const [stage, setStage] = useState('up')
  const [status, setStatus] = useState('Загрузка модели...')
  const [isReady, setIsReady] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [videoUrl, setVideoUrl] = useState(null)

  useEffect(() => {
    latestHudRef.current = { count, angle, stage }
  }, [count, angle, stage])

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl)
    }
  }, [videoUrl])

  useEffect(() => {
    let isMounted = true

    async function initPose() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        )
        const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        })

        if (isMounted) {
          landmarkerRef.current = poseLandmarker
          setIsReady(true)
          setStatus('Готово. Нажмите «Старт» и встаньте боком к камере')
        }
      } catch (err) {
        console.error(err)
        if (isMounted) {
          setStatus('Ошибка загрузки модели распознавания')
        }
      }
    }

    initPose()

    return () => {
      isMounted = false
      stopRecording()
      stopCamera()
      landmarkerRef.current?.close()
    }
  }, [])

  const pickMimeType = () => {
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ]
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || ''
  }

  const startRecording = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !isRunning || isRecording) return

    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480

    const ctx = canvas.getContext('2d')

    const drawFrame = () => {
      if (!recorderRef.current || recorderRef.current.state === 'inactive') return

      ctx.save()
      ctx.scale(-1, 1)
      ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height)
      ctx.restore()

      const { count: c, angle: a, stage: s } = latestHudRef.current
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
      ctx.fillRect(16, 16, 240, 84)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillText(`Отжимания: ${c}`, 28, 52)

      ctx.font = '16px sans-serif'
      ctx.fillStyle = s === 'down' ? '#fbbf24' : '#34d399'
      ctx.fillText(`${a}° · ${s === 'down' ? 'Внизу' : 'Вверху'}`, 28, 82)

      drawRafRef.current = requestAnimationFrame(drawFrame)
    }

    const canvasStream = canvas.captureStream(30)
    const mimeType = pickMimeType()
    const recorder = new MediaRecorder(
      canvasStream,
      mimeType ? { mimeType } : undefined
    )

    chunksRef.current = []
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
    }

    recorder.onstop = () => {
      if (drawRafRef.current) cancelAnimationFrame(drawRafRef.current)
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || 'video/webm',
      })
      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(blob)
      })
      setIsRecording(false)
    }

    recorderRef.current = recorder
    recorder.start(250)
    setIsRecording(true)
    drawFrame()
  }

  const stopRecording = () => {
    if (drawRafRef.current) cancelAnimationFrame(drawRafRef.current)
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }

  const startCamera = async () => {
    if (!landmarkerRef.current) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false,
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setIsRunning(true)
        setStatus('Камера активна')
        detectFrame()
      }
    } catch (err) {
      console.error(err)
      setStatus('Нет доступа к камере')
    }
  }

  const stopCamera = () => {
    stopRecording()
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    const stream = videoRef.current?.srcObject
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
    setIsRunning(false)
    setStatus('Камера остановлена')
  }

  const detectFrame = () => {
    const video = videoRef.current
    const landmarker = landmarkerRef.current

    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detectFrame)
      return
    }

    const results = landmarker.detectForVideo(video, performance.now())

    if (results.landmarks && results.landmarks.length > 0) {
      const lm = results.landmarks[0]

      const leftVis = (lm[11].visibility + lm[13].visibility + lm[15].visibility) / 3
      const rightVis = (lm[12].visibility + lm[14].visibility + lm[16].visibility) / 3

      const isLeft = leftVis >= rightVis
      const shoulder = isLeft ? lm[11] : lm[12]
      const elbow = isLeft ? lm[13] : lm[14]
      const wrist = isLeft ? lm[15] : lm[16]

      if (shoulder.visibility > 0.6 && elbow.visibility > 0.6 && wrist.visibility > 0.6) {
        const currentAngle = Math.round(calculateAngle(shoulder, elbow, wrist))
        setAngle(currentAngle)

        if (currentAngle < 90 && stageRef.current === 'up') {
          stageRef.current = 'down'
          setStage('down')
        }

        if (currentAngle > 155 && stageRef.current === 'down') {
          const now = Date.now()
          if (now - lastCountTimeRef.current > 600) {
            stageRef.current = 'up'
            setStage('up')
            lastCountTimeRef.current = now
            setCount((prev) => prev + 1)
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(detectFrame)
  }

  const resetCounter = () => {
    setCount(0)
    stageRef.current = 'up'
    setStage('up')
  }

  return (
    <section className={styles.container}>
      <h2 className={styles.title}>Счётчик отжиманий</h2>
      <p className={styles.status}>{status}</p>

      <div className={styles.videoWrapper}>
        <video
          ref={videoRef}
          playsInline
          muted
          className={styles.video}
        />
        {isRunning && (
          <span
            className={`${styles.badgeOverlay} ${
              stage === 'down' ? styles.stageDown : styles.stageUp
            }`}
          >
            {stage === 'down' ? 'Фаза: Внизу' : 'Фаза: Вверху'}
          </span>
        )}
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Отжимания</span>
          <span className={styles.statValue}>{count}</span>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>Угол в локте</span>
          <span className={styles.statValue}>{angle}°</span>
        </div>
      </div>

      <div className={styles.controls}>
        {!isRunning ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={!isReady}
            className={`${styles.btn} ${styles.btnStart}`}
          >
            Старт
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className={`${styles.btn} ${styles.btnStop}`}
          >
            Стоп
          </button>
        )}

        <button
          type="button"
          onClick={resetCounter}
          className={`${styles.btn} ${styles.btnReset}`}
        >
          Сброс
        </button>
      </div>

      {/* Скрытый canvas для склейки видео и счётчика */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Кнопки записи видео по желанию */}
      <div className={styles.controls}>
        {isRunning && !isRecording && (
          <button
            type="button"
            onClick={startRecording}
            className={`${styles.btn} ${styles.btnRecord}`}
          >
            ● Записать видео
          </button>
        )}

        {isRecording && (
          <button
            type="button"
            onClick={stopRecording}
            className={`${styles.btn} ${styles.btnStop}`}
          >
            ■ Остановить запись
          </button>
        )}
      </div>

      {videoUrl && (
        <div className={styles.previewBox}>
          <video
            src={videoUrl}
            controls
            playsInline
            className={styles.previewVideo}
          />
          <a
            href={videoUrl}
            download={`pushups-${count}.webm`}
            className={styles.downloadLink}
          >
            Скачать видео
          </a>
        </div>
      )}
    </section>
  )
}
