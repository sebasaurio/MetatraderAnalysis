import { motion } from 'framer-motion'

const pageVariants = {
  initial: {
    opacity: 0,
    x: 20,
  },
  in: {
    opacity: 1,
    x: 0,
  },
  out: {
    opacity: 0,
    x: -20,
  },
}

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.4,
}

export default function PageTransition({ children }) {
  return (
    <motion.div
      initial="initial"
      animate="in"
      exit="out"
      variants={pageVariants}
      transition={pageTransition}
    >
      {children}
    </motion.div>
  )
}

export function StaggerContainer({ children, delay = 0 }) {
  const containerVariants = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: delay,
      },
    },
  }

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={containerVariants}
    >
      {children}
    </motion.div>
  )
}

export function FadeInUp({ children, delay = 0 }) {
  const itemVariants = {
    initial: { opacity: 0, y: 20 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'tween',
        ease: 'easeOut',
        duration: 0.4,
        delay,
      },
    },
  }

  return (
    <motion.div variants={itemVariants} initial="initial" animate="animate">
      {children}
    </motion.div>
  )
}