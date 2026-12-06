import type { WorkoutRoutine } from '../types';

export const WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'morning-wake-flow',
    title: 'Morning Wake-Up Flow',
    level: 'Beginner Friendly',
    totalMinutes: 7,
    xpReward: 40,
    focusArea: 'Energy & Posture',
    steps: [
      {
        title: 'Neck & Shoulder Rolls',
        phase: 'Warm-Up',
        durationSec: 45,
        instruction: 'Roll shoulders slowly backward and forward. Keep your breathing smooth.',
      },
      {
        title: 'Arm Circles & Torso Twists',
        phase: 'Warm-Up',
        durationSec: 45,
        instruction: 'Gentle wide circles with both arms, then easy side-to-side torso turns.',
      },
      {
        title: 'Bodyweight Squats',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Feet shoulder-width apart, sit back like into a chair, keep chest tall. Go at your pace.',
      },
      {
        title: 'Incline or Knee Push-Ups',
        phase: 'Main Move',
        durationSec: 50,
        instruction: 'Hands on a sturdy desk/wall or on knees. Lower with control, keep core steady.',
      },
      {
        title: 'Marching High Knees',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Lift knees alternately at a comfortable rhythm. Low impact, steady energy.',
      },
      {
        title: 'Standing Forward Fold & Deep Breaths',
        phase: 'Cool-Down',
        durationSec: 60,
        instruction: 'Soften your knees, let arms hang relaxed, and take 5 slow, deep breaths.',
      },
    ],
  },
  {
    id: 'desk-posture-reset',
    title: 'Study Break Posture Reset',
    level: 'All Levels',
    totalMinutes: 6,
    xpReward: 35,
    focusArea: 'Core & Back',
    steps: [
      {
        title: 'Cat-Cow Spine Mobility',
        phase: 'Warm-Up',
        durationSec: 50,
        instruction: 'On hands and knees, arch and round your back gently with each breath.',
      },
      {
        title: 'Glute Bridges',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Lie on your back, knees bent. Lift hips gently, pause 1 second, lower smoothly.',
      },
      {
        title: 'Forearm or Knee Plank',
        phase: 'Main Move',
        durationSec: 45,
        instruction: 'Keep a straight line from shoulders to knees or heels. Stop and rest anytime.',
      },
      {
        title: 'Bird-Dog Balance',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Extend opposite arm and leg slowly while keeping your hips level.',
      },
      {
        title: 'Child’s Pose Stretch',
        phase: 'Cool-Down',
        durationSec: 60,
        instruction: 'Sit hips back toward heels, reach arms forward, relax shoulders.',
      },
    ],
  },
  {
    id: 'athletic-stamina-circuit',
    title: 'Steady Stamina Circuit',
    level: 'Moderate',
    totalMinutes: 9,
    xpReward: 55,
    focusArea: 'Full Body Strength',
    steps: [
      {
        title: 'Jumping Jacks or Step Jacks',
        phase: 'Warm-Up',
        durationSec: 50,
        instruction: 'Warm up your heart rate gradually. Step side-to-side if you want zero jumping.',
      },
      {
        title: 'Hip Hinges & Leg Swings',
        phase: 'Warm-Up',
        durationSec: 45,
        instruction: 'Hold a wall or chair for balance and swing each leg gently front-to-back.',
      },
      {
        title: 'Reverse Lunges',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Step one foot back, lower gently, push back up. Alternate sides.',
      },
      {
        title: 'Push-Up Holds & Reps',
        phase: 'Main Move',
        durationSec: 50,
        instruction: 'Do clean reps at your comfortable angle (wall, desk, knees, or toes).',
      },
      {
        title: 'Shadow Boxing or Fast Feet',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Light, bouncy punches in the air or quick steps in place. Keep it fun!',
      },
      {
        title: 'Wall Calf & Chest Stretch',
        phase: 'Cool-Down',
        durationSec: 60,
        instruction: 'Press palms gently on a doorframe or wall to open shoulders, breathe slowly.',
      },
    ],
  },
  {
    id: 'active-rest-mobility',
    title: 'Active Recovery & Mobility',
    level: 'Rest Day Safe',
    totalMinutes: 5,
    xpReward: 30,
    focusArea: 'Recovery & Calm',
    steps: [
      {
        title: 'Box Breathing Setup',
        phase: 'Warm-Up',
        durationSec: 45,
        instruction: 'Inhale 4 seconds, hold 4, exhale 4, pause 4. Let your shoulders drop.',
      },
      {
        title: 'Seated Hamstring Reach',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Sit tall with one leg extended, lean gently forward only to a mild stretch.',
      },
      {
        title: 'Figure-Four Hip Stretch',
        phase: 'Main Move',
        durationSec: 60,
        instruction: 'Lie back or sit in a chair, cross one ankle over opposite knee gently.',
      },
      {
        title: 'Thoracic Openers',
        phase: 'Cool-Down',
        durationSec: 60,
        instruction: 'Lie on your side with knees bent and open your top arm wide like a book.',
      },
    ],
  },
];

export const REST_DAY_GUIDANCE = [
  'Muscles and focus recover when you rest — taking 1–2 lighter days each week makes you stronger, not behind.',
  'Soreness means your body is adapting. Choose the Active Recovery & Mobility flow or a calm 10-minute walk instead of pushing hard.',
  'Consistent sleep and drinking water do more for your energy than any intense workout.',
];
