'use client'

import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import styles from './PushupCounter.module.css'
import Link from 'next/link'

function calculateAngle(a, b, c) {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)
  let angle = Math.abs((radians * 180.0) / Math.PI)
  if (angle > 180.0) {
    angle = 360 - angle
  }
  return angle
}

export default function PushupCounter() {
  const videoRef = useRef(null)
  const landmarkerRef = useRef(null)
  const rafRef = useRef(null)

  const stageRef = useRef('up')
  const lastCountTimeRef = useRef(0)

  const [count, setCount] = useState(0)
  const [angle, setAngle] = useState(180)
  const [stage, setStage] = useState('up')
  const [status, setStatus] = useState('Загрузка модели...')
  const [isReady, setIsReady] = useState(false)
  const [isRunning, setIsRunning] = useState(false)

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
      stopCamera()
      landmarkerRef.current?.close()
    }
  }, [])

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

      <Link href='/' className={styles.p_lnk}>
        вернуться домой
      </Link>
    </section>
  )
}