import type { Project } from '../../types/project';

export const SAMPLE_PROJECT_ID = 'sample_city_of_echoes';
export const SAMPLE_ASSET_ID = 'sample_asset_city_of_echoes';
export const SAMPLE_ARTWORK_PATH = '/assets/sample-thumbnail.png';

export function createSampleProject(): Project {
  const now = '2026-12-01T18:00:00.000Z';

  return {
    id: SAMPLE_PROJECT_ID,
    name: 'City of Echoes',
    projectType: 'music_video',
    isSample: true,
    createdAt: now,
    updatedAt: now,
    schemaVersion: 1,
    brief: {
      projectName: 'City of Echoes',
      projectType: 'music_video',
      genre: 'Alternative Electronic',
      story:
        'A person walking through a rain-lit city at night, remembering someone they have lost while distant streetlamps and neon reflections blur across empty streets.',
      mood: ['Atmospheric', 'Lonely', 'Cinematic'],
      targetAudience: 'Fans of atmospheric electronic music and nocturnal visual storytelling',
      language: 'English',
      creatorName: 'Kaelen Vance',
      additionalInstructions:
        'Emphasise the visual storytelling, restraint, and quiet nighttime atmosphere.',
    },
    releasePackage: {
      titles: [
        { id: 'title_1', text: 'Kaelen Vance — City of Echoes (Official Music Video)' },
        { id: 'title_2', text: 'City of Echoes | Late-Night Electronic Visual Film' },
        { id: 'title_3', text: 'Walking Through Rain & Memory — City of Echoes (Music Video)' },
        { id: 'title_4', text: 'City of Echoes — Kaelen Vance [4K Nightscape Visual]' },
        { id: 'title_5', text: 'Between Neon & Silence: City of Echoes (Official Video)' },
      ],
      selectedTitleId: 'title_1',
      description: `Directed as a quiet nocturnal walk through memory, "City of Echoes" pairs warm analog synth textures with rain-washed urban stillness.

Following a lone figure moving past closing storefronts, wet intersections, and late-night transit reflections, the visual piece explores how familiar city streets hold the resonance of people who are no longer there.

Listen with headphones in a quiet room, and let us know which frame stayed with you.

Credits:
Artist & Sound: Kaelen Vance
Project: City of Echoes (Official Music Video)`,
      hashtags: [
        '#CityOfEchoes',
        '#KaelenVance',
        '#AlternativeElectronic',
        '#OfficialMusicVideo',
        '#CinematicElectronic',
        '#NightVisuals',
        '#IndieElectronic',
        '#SynthAtmosphere',
        '#VisualStorytelling',
        '#LateNightListening',
      ],
      keywords: [
        'City of Echoes music video',
        'Kaelen Vance City of Echoes',
        'alternative electronic music video',
        'atmospheric night music video',
        'cinematic electronic visual',
        'late night synth music',
        'melancholic electronic track',
        'rain city night aesthetic video',
        'indie electronic official video',
        'nocturnal visual storytelling',
        'ambient electronic release',
        'moody urban music film',
        'headphone electronic music',
        'lonely night walk aesthetic',
        'cinematic indie music release',
      ],
      thumbnailConcepts: [
        {
          id: 'concept_1',
          name: 'Rainlit Crossing',
          visualDirection:
            'A solitary silhouette standing near a rain-slicked crosswalk at midnight, framed wide with deep shadow on the left and warm amber reflections stretching across dark asphalt.',
          subject: 'A lone figure in a dark coat seen from behind at three-quarter distance',
          environment: 'Empty downtown street corner after rain with distant blurred towers',
          lighting: 'Warm sodium amber streetlamp backlight cutting through cool midnight blue fog',
          colorPalette: ['#0C1420', '#E2A657', '#355A7A', '#13161C'],
          composition:
            'Rule-of-thirds placement with the figure positioned on the right third and open shadow space on the left for bold title typography.',
          emotionalTone: 'Reflective, solitary, quietly cinematic',
          textOverlaySuggestion: 'CITY OF ECHOES',
          textPlacement: 'Left-aligned in the upper-left dark sky and fog negative space',
          imagePrompt:
            'Wide cinematic night photograph of a solitary figure in a dark trench coat standing near a rain-soaked urban crosswalk, looking down a misty empty street. Warm golden amber streetlamps contrasting against deep midnight slate blue shadows, glowing wet asphalt reflections, anamorphic depth of field, clean unobstructed dark shadow area on the left third.',
        },
        {
          id: 'concept_2',
          name: 'Glass Window Reflection',
          visualDirection:
            'Close-up profile through a raindrop-streaked café or tram window, layering blurred city tail-lights over a calm, contemplative gaze.',
          subject: 'Half-lit profile behind rain-covered glass',
          environment: 'Late-night city tram interior overlooking glowing avenues',
          lighting: 'Cool cyan interior key light balanced by soft bokeh gold and crimson reflections',
          colorPalette: ['#0B1117', '#67A8C9', '#D67D5C', '#1D222A'],
          composition:
            'Tight asymmetrical portrait on the right with dark defocused glass reflections filling the left half of the frame.',
          emotionalTone: 'Intimate, nostalgic, wistful',
          textOverlaySuggestion: 'ECHOES AT 2AM',
          textPlacement: 'Centered vertically along the dark left reflection panel',
          imagePrompt:
            'Cinematic close-up through a rain-beaded tram window at night showing a contemplative silhouette in soft cyan light with warm golden city bokeh reflections layered across dark glass, shallow depth of field, clean dark negative space on the left.',
        },
        {
          id: 'concept_3',
          name: 'Overpass Horizon',
          visualDirection:
            'Elevated wide shot from a concrete pedestrian overpass looking out over silent wet avenues fading into low mist and a single bright lime-tinted exit sign.',
          subject: 'Lone person leaning by a wet concrete railing overlooking empty lanes',
          environment: 'Foggy elevated city walkway above deserted multi-lane street',
          lighting: 'Muted steel-blue ambient night sky accented by crisp distant light streaks',
          colorPalette: ['#090B0E', '#B7F36B', '#485A6E', '#1F262E'],
          composition:
            'Strong architectural leading lines pulling the eye toward the horizon, leaving clean dark sky across the upper left.',
          emotionalTone: 'Expansive, hushed, atmospheric',
          textOverlaySuggestion: 'LOST IN ECHOES',
          textPlacement: 'Upper-left atmospheric sky above the bridge railing',
          imagePrompt:
            'Atmospheric wide angle frame from a wet concrete pedestrian overpass at night, distant lone silhouette gazing toward misty city avenues below, dramatic leading lines, muted slate and soft lime-white streetglow accents, clean open dark sky in the upper left.',
        },
      ],
      pinnedComment:
        'This one was built for quiet late-night walks after the rain stops. Which shot or moment hit closest to home for you? Thanks for spending a few minutes inside City of Echoes.',
      generatedAt: now,
    },
    thumbnail: {
      selectedConceptId: 'concept_1',
      originalAssetId: SAMPLE_ASSET_ID,
      updatedAt: now,
      editorSettings: {
        width: 1280,
        height: 720,
        textElements: [
          {
            id: 'text_primary',
            label: 'Primary Headline',
            text: 'CITY OF ECHOES',
            x: 84,
            y: 230,
            fontFamily: 'Space Grotesk',
            fontSize: 78,
            fontWeight: 700,
            color: '#F4F5F2',
            alignment: 'left',
            letterSpacing: 3,
            shadowEnabled: true,
            outlineEnabled: false,
          },
          {
            id: 'text_secondary',
            label: 'Subtitle Tag',
            text: 'OFFICIAL MUSIC VIDEO',
            x: 88,
            y: 332,
            fontFamily: 'Inter',
            fontSize: 26,
            fontWeight: 600,
            color: '#B7F36B',
            alignment: 'left',
            letterSpacing: 6,
            shadowEnabled: true,
            outlineEnabled: false,
          },
        ],
      },
    },
  };
}
