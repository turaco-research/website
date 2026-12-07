export const hf = 'https://huggingface.co/turaco-research'
export const github = 'https://github.com/turaco-research'
export const corpus = 'https://mozilladatacollective.com/datasets/cmu61lm5800kco107ohj0e507'
export const samples = [
  ['We no di hear you fine.', 'nano-00.mp3'],
  ['You go put dat chop dem for mbanda.', 'nano-01.mp3'],
  ['You fit gi me mimbo?', 'nano-02.mp3'],
]

export const releases = [
  {
    id: 'turaco-asr-wes-base', name: 'turaco-asr-wes-base', short: 'Turaco ASR', type: 'Speech recognition', language: 'Cameroon Pidgin English', art: 'asr',
    pitch: 'Transcribes Cameroon Pidgin English speech.',
    searchDescription: 'Transcribe Cameroon Pidgin English with turaco-asr-wes-base. Review training data, inference code, and the 40.02% word error rate on 322 held-out recordings.',
    package: 'Includes a Transformers checkpoint and processor, training metrics, and an inference example.',
    metrics: [['40.02%', 'Word error rate'], ['86.92%', 'Base model word error rate'], ['322', 'Held-out test recordings']],
    data: 'Trained for three epochs on a Tesla T4 using 6,171 Common Voice 27.0 clips. The data covers 7.04 hours from nine speakers at 16 kHz mono.',
    evaluation: 'On 80 read-speech clips with new speakers and prompts, word error rate was 43.98% versus 79.20% for the Base model. Conversational, noisy, and on-device performance remain unmeasured.',
    code: 'from transformers import pipeline\n\nasr = pipeline("automatic-speech-recognition",\n               model="turaco-research/turaco-asr-wes-base")\nprint(asr("speech.wav")["text"])',
    license: 'Apache-2.0', upstream: ['OpenAI Whisper Base', 'https://huggingface.co/openai/whisper-base'],
  },
  {
    id: 'turaco-nano-tts-wes', name: 'Turaco-nano-tts-wes', short: 'Turaco Nano', type: 'Text to speech', language: 'Cameroon Pidgin English', art: 'tts',
    pitch: 'Turns Cameroon Pidgin English text into speech.',
    searchDescription: 'Hear Turaco Nano turn Cameroon Pidgin English text into speech. Explore its 177 MB browser weights, single-speaker training data, and local WebAssembly demo.',
    package: 'Built for CPU and browser inference. Includes weights, tokenizer, a pilot voice, the training recipe, and a Q8 WebAssembly build.',
    metrics: [['177 MB', 'Q8 browser weights'], ['109.5M', 'Parameters including codec'], ['35.38%', 'Validation objective decrease']],
    data: 'Used 998 single-speaker Common Voice 27.0 clips. Transcript-grouped splits had 897 training, 50 validation, and 51 test clips. Training ran for 200 steps on a Tesla T4.',
    evaluation: 'The held-out, teacher-forced objective fell from 0.527815 to 0.341064. We verified desktop browser generation and playback. Pronunciation, accent, long-form speech, and mobile performance still need evaluation.',
    code: 'from pocket_tts import TTSModel\nimport scipy.io.wavfile\n\nrepo = "hf://turaco-research/turaco-nano-tts-wes"\nmodel = TTSModel.load_model(config=f"{repo}/wes.yaml")\nvoice = model.get_state_for_audio_prompt(f"{repo}/voice.safetensors")\naudio = model.generate_audio(voice, "I di go for ma wok.")\nscipy.io.wavfile.write("speech.wav", model.sample_rate, audio.numpy())',
    license: 'CC BY 4.0', upstream: ['Kyutai Pocket TTS', 'https://huggingface.co/kyutai/pocket-tts'],
    demo: ['/playground/', 'Try in browser'],
  },
  {
    id: 'turaco-csm-tts-wes-1b', name: 'Turaco-csm-tts-wes-1b', short: 'Turaco CSM', type: 'Text to speech', language: 'Cameroon Pidgin English', art: 'tts',
    pitch: 'Generates reference-conditioned speech in Cameroon Pidgin English.',
    searchDescription: 'Listen to Cameroon Pidgin speech from Turaco CSM. Explore the reference-conditioned research model, training setup, sample audio, and released weights.',
    package: 'A single-speaker pilot with merged FP16 weights, a processor, a Colab notebook, and paired samples.',
    metrics: [['3.30 GB', 'Released weight files'], ['1.63B', 'Parameters'], ['15.93%', 'Validation loss decrease']],
    data: 'Trained for 60 steps on a Tesla T4, with 400 training and 32 validation clips from Common Voice 27.0.',
    evaluation: 'Teacher-forced validation loss fell from 6.102216 to 5.130048. The merged checkpoint passed reload and speech generation checks. Pronunciation still needs native-speaker review.',
    code: [
      'import torch',
      'import soundfile as sf',
      'from transformers import AutoProcessor, CsmForConditionalGeneration',
      '',
      'repo = "turaco-research/turaco-csm-tts-wes-1b"',
      'processor = AutoProcessor.from_pretrained(repo)',
      'model = CsmForConditionalGeneration.from_pretrained(',
      '    repo, torch_dtype=torch.float16, device_map="auto").eval()',
      'inputs = processor("[0]I di kam na for kam.", add_special_tokens=True).to(model.device)',
      'with torch.inference_mode():',
      '    audio = model.generate(**inputs, max_new_tokens=125, output_audio=True)',
      'sf.write("speech.wav", audio[0].float().cpu().numpy().squeeze(), 24000)',
    ].join('\n'),
    license: 'Apache-2.0', upstream: ['Sesame CSM 1B via Unsloth', 'https://huggingface.co/unsloth/csm-1b'],
    demo: ['/playground/#samples', 'Listen to sample'],
  },
  {
    id: 'Turaco-gem-mt-en-wes', name: 'Turaco-gem-mt-en-wes', short: 'Turaco Gem', type: 'Translation', language: 'English → Cameroon Pidgin', art: 'mt',
    pitch: 'Translates English text into Cameroon Pidgin.',
    searchDescription: 'Translate English into Cameroon Pidgin with Turaco Gem. Download the weights and examine internal translation scores and limits on unfamiliar text.',
    package: 'Includes Transformers and GGUF weights, evaluation files, and Pidgin language-code support.',
    metrics: [['43.09', 'Internal chrF++'], ['25.54', 'Internal SacreBLEU'], ['1,354', 'Held-out examples']],
    data: 'Trained on cleaned English–Cameroon Pidgin MT560 pairs using a grouped split.',
    evaluation: 'Training and test splits come from the same source corpus. The model can produce empty outputs or struggle on unfamiliar text. External and speaker-reviewed evaluation is pending.',
    license: 'Gemma Terms of Use', upstream: ['Google TranslateGemma 4B', 'https://huggingface.co/google/translategemma-4b-it'],
  },
  {
    id: 'Turaco-NLLB-mt-en-wes', name: 'Turaco-NLLB-mt-en-wes', short: 'Turaco NLLB', type: 'Translation', language: 'English → Cameroon Pidgin', art: 'mt',
    pitch: 'Translates English text into Cameroon Pidgin with a sequence-to-sequence model.',
    searchDescription: 'Explore Turaco NLLB for English-to-Cameroon Pidgin translation, including its tokenizer, training corpus, evaluation recipe, and noncommercial license.',
    package: 'Includes weights, a tokenizer, language-code details, and an evaluation recipe.',
    metrics: [['29.32', 'Internal chrF++'], ['9.38', 'Internal SacreBLEU'], ['300', 'Held-out examples']],
    data: 'Trained on cleaned English–Cameroon Pidgin MT560 pairs, grouped to reduce overlap across splits.',
    evaluation: 'Training and test splits come from the same source corpus. External speaker-reviewed evaluation is pending.',
    license: 'CC BY-NC 4.0', upstream: ['Meta NLLB-200 distilled 600M', 'https://huggingface.co/facebook/nllb-200-distilled-600M'],
  },
  {
    id: 'Turaco-mt-fr-gh', name: 'Turaco-mt-fr-gh', short: 'Turaco Ghomálá', type: 'Translation', language: 'French → Ghomálá', art: 'mt',
    pitch: 'Translates French text into Ghomálá, a Grassfields language spoken in Cameroon.',
    searchDescription: 'Explore a French-to-Ghomálá translation pilot for a Grassfields language of Cameroon. Review preliminary BLEU and chrF2 scores and access the model weights.',
    package: 'Includes a sequence-to-sequence checkpoint and tokenizer.',
    metrics: [['4.9', 'French → Ghomálá BLEU'], ['19.1', 'French → Ghomálá chrF2']],
    data: 'Trained on parallel French–Ghomálá examples.',
    evaluation: 'Preliminary quality is limited, especially into Ghomálá. Fluency and meaning need community review.',
    license: 'See repository and upstream terms', upstream: ['Meta NLLB-200', 'https://huggingface.co/facebook/nllb-200-distilled-600M'],
  },
  {
    id: 'Turaco-E2B-it-mt-en-wes', name: 'Turaco-E2B-it-mt-en-wes', short: 'Turaco E2B', type: 'Translation', language: 'English → Cameroon Pidgin', art: 'mt',
    pitch: 'Translates English to Cameroon Pidgin with an instruction prompt.',
    searchDescription: 'Run English-to-Cameroon Pidgin translation with Turaco E2B. Explore the instruction format, Q8 GGUF export, and Google Colab example.',
    package: 'Includes Transformers weights, a Q8 GGUF export, and a Colab example.',
    data: 'Training used English–Cameroon Pidgin sentence pairs from MT560.',
    evaluation: 'Evaluation is preliminary and qualitative. Use human review where errors carry consequences.',
    license: 'Apache-2.0 per repository metadata', upstream: ['Google Gemma 4 E2B', 'https://huggingface.co/google/gemma-4-E2B-it'],
    demo: ['https://colab.research.google.com/drive/1JYeBGOzfmecF7lJtIHoHvlE3GtsKEjKm?usp=sharing', 'Open Colab'],
  },
  {
    id: 'Turaco-8B-v0.1', name: 'Turaco-8B-v0.1', short: 'Turaco 8B', type: 'Language model', language: 'See repository', art: 'lm',
    pitch: 'An early Turaco language model with about 8B parameters.',
    searchDescription: 'Explore Turaco’s early 8B language model, including its PyTorch and GGUF weight formats and the limits of the published documentation.',
    opening: 'is an early language model with about 8B parameters.',
    package: 'Includes PyTorch weights, a tokenizer, and FP16 and Q4_K_M GGUF files.',
    evaluation: 'The Hub repository lacks documentation on training data, evaluation, language coverage, and licensing.',
  },
]

export const articles = [
  {
    slug: 'recognizing-cameroon-pidgin', category: 'Research note', title: 'Measuring Cameroon Pidgin speech recognition', art: 'asr',
    summary: 'Results on recordings with new speakers and prompts.',
    searchDescription: 'See how held-out speakers and prompts affect Cameroon Pidgin speech recognition, with word error rates for the Base model and the trained Turaco checkpoint.',
    sections: [
      ['Test on new speakers', 'We held out speakers for development and testing. A stricter test subset also held out the sentences they read.'],
      ['Word error rates', 'On 322 read-speech clips, word error rate fell from 86.92% for the Base model to 40.02% for turaco-asr-wes-base. On the stricter subset, it was 43.98%.'],
      ['What to test next', 'Test conversation, noise, and regional speech. Ask native speakers which spelling differences count as errors.'],
    ], links: [['Read the release', '/models/turaco-asr-wes-base/']],
  },
  {
    slug: 'pidgin-speech-in-the-browser', category: 'Engineering', title: 'Cameroon Pidgin speech in the browser', art: 'tts',
    summary: 'How Turaco Nano runs on a browser CPU.',
    searchDescription: 'Learn how Turaco Nano produces Cameroon Pidgin speech on a browser CPU with 177 MB of Q8 weights, local storage, and a single-speaker pilot voice.',
    sections: [
      ['Run locally', 'The first run downloads the weights, tokenizer, and pilot voice. A browser worker generates speech without sending your text.'],
      ['Reduce the download', 'The browser build stores 24 transformer matrices at eight bits and omits the unused speaker encoder. The result is 177 MB of weights, including the speech decoder.'],
      ['Evaluate the voice', 'The pilot trained on one speaker reading sentences. Native-speaker listening is needed to assess pronunciation, rhythm, and accent.'],
    ], links: [['Try Turaco Nano', '/playground/'], ['Read the release', '/models/turaco-nano-tts-wes/']],
  },
  {
    slug: 'evaluating-pidgin-translation', category: 'Research note', title: 'How we evaluate Pidgin translation', art: 'mt',
    summary: 'What internal scores measure and where speaker review matters.',
    searchDescription: 'Read how Turaco evaluates English-to-Cameroon Pidgin translation using grouped test splits, reference-based metrics, and review by native speakers.',
    sections: [
      ['Report the test split', 'Our release cards report chrF++, SacreBLEU, and translation edit rate alongside the corpus and grouped split.'],
      ['Include speaker review', 'A sentence can have several natural translations. Native speakers can judge meaning, fluency, and regional usage alongside reference-based scores.'],
      ['Test beyond the training corpus', 'External evaluation should cover everyday conversation, new domains, and regional variation. Compare scores only under their stated test conditions.'],
    ], links: [['Explore translation models', '/models/#translation'], ['View cleaned sentence pairs', hf.replace('/turaco-research', '/datasets/turaco-research/Turaco-NLLB-mt-en-wes-cleaned-dataset')]],
  },

]

export const pillars = [
  ['Linguistic inclusion', 'Language communities help choose what we build, what data we collect, and how we evaluate it.', 'asr'],
  ['Open research', 'We share models, methods, and results where licensing and consent permit.', 'mt'],
  ['Edge-first AI', 'We design for everyday devices and unreliable connections. We measure language quality alongside memory, storage, and latency.', 'edge'],
]
