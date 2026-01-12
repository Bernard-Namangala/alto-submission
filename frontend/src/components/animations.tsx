'use client';

import { motion, useScroll, useTransform, useSpring, useInView } from 'framer-motion';
import { useRef, ReactNode } from 'react';

// -----------------------------------------------------------------------------
// BlurReveal: Smoothly reveals content with a blur and lift effect
// -----------------------------------------------------------------------------
interface BlurRevealProps {
    children: ReactNode;
    delay?: number;
    duration?: number;
    yOffset?: number;
    className?: string;
}

export const BlurReveal = ({
    children,
    delay = 0,
    duration = 0.8,
    yOffset = 20,
    className = ""
}: BlurRevealProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, filter: 'blur(10px)', y: yOffset }}
            whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
};

// -----------------------------------------------------------------------------
// Parallax: Moves content based on scroll position to create depth
// -----------------------------------------------------------------------------
interface ParallaxProps {
    children: ReactNode;
    offset?: number;
    className?: string;
}

export const Parallax = ({ children, offset = 50, className = "" }: ParallaxProps) => {
    const ref = useRef(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start end", "end start"]
    });

    const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);
    const ySmooth = useSpring(y, { stiffness: 100, damping: 30, restDelta: 0.001 });

    return (
        <div ref={ref} className={className}>
            <motion.div style={{ y: ySmooth }}>
                {children}
            </motion.div>
        </div>
    );
};

// -----------------------------------------------------------------------------
// CrazyScrollCard: A hero card that rotates and tilts based on scroll interactions
// -----------------------------------------------------------------------------
interface CrazyScrollCardProps {
    children: ReactNode;
    className?: string;
}

export const CrazyScrollCard = ({ children, className = "" }: CrazyScrollCardProps) => {
    const ref = useRef(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start end", "end start"]
    });

    // Crazy Physics: Rotate on X and Y axis as you scroll, and scale with a spring
    const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [25, 0, -25]); // Increased tilt
    const rotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-15, 0, 15]); // Add slight Y rotation
    const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1, 0.85]);
    const y = useTransform(scrollYProgress, [0, 1], [100, -100]); // Vertical parallax

    const springConfig = { stiffness: 100, damping: 30, bounce: 0.5 };
    const rotateXSmooth = useSpring(rotateX, springConfig);
    const rotateYSmooth = useSpring(rotateY, springConfig);
    const scaleSmooth = useSpring(scale, springConfig);
    const ySmooth = useSpring(y, springConfig);

    return (
        <div ref={ref} className={`perspective-1000 ${className}`}>
            <motion.div
                style={{
                    rotateX: rotateXSmooth,
                    rotateY: rotateYSmooth,
                    scale: scaleSmooth,
                    y: ySmooth
                }}
                className="transform-style-3d will-change-transform"
            >
                {children}
            </motion.div>
        </div>
    );
};

// -----------------------------------------------------------------------------
// VelocityScroll: Marquee text that speeds up based on scroll velocity
// -----------------------------------------------------------------------------
interface VelocityScrollProps {
    children: ReactNode;
    baseVelocity?: number;
    className?: string;
}

export const VelocityScroll = ({ children, baseVelocity = 2, className = "" }: VelocityScrollProps) => {
    return (
        <div className="overflow-hidden whitespace-nowrap flex gap-8 py-4 mask-fade-sides">
            <motion.div
                className={`flex gap-8 items-center ${className}`}
                animate={{ x: [0, -1000] }}
                transition={{
                    x: {
                        repeat: Infinity,
                        repeatType: "loop",
                        duration: 20,
                        ease: "linear",
                    },
                }}
            >
                {children}
                {children}
                {children}
                {children}
            </motion.div>
        </div>
    );
}

// -----------------------------------------------------------------------------
// ScaleInWrapper: Simple pop-in animation for CTAs or badges
// -----------------------------------------------------------------------------
export const ScaleIn = ({ children, delay = 0, className = "" }: { children: ReactNode, delay?: number, className?: string }) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay }}
            className={className}
        >
            {children}
        </motion.div>
    )
}

// -----------------------------------------------------------------------------
// ScrollFloat: Gentle floating movement controlled by scroll
// -----------------------------------------------------------------------------
export const ScrollFloat = ({ children, speed = 1 }: { children: ReactNode, speed?: number }) => {
    const ref = useRef(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
    const y = useTransform(scrollYProgress, [0, 1], [0, -100 * speed]);

    return (
        <div ref={ref}>
            <motion.div style={{ y }}>{children}</motion.div>
        </div>
    )
}
