import { Paper } from '../types/paper';

export const SAMPLE_PAPERS: Paper[] = [
  {
    id: 'SAMPLE-001',
    dateAdded: '2026-10-12',
    title: 'BanglaBERT: Language Model Pretraining and Benchmarks for Low-Resource Language Understanding',
    authors: 'Abhik Bhattacharjee, Tahmid Hasan, Wasi Uddin Ahmad, Kazi Samin',
    year: '2022',
    journal: 'Findings of NAACL 2022',
    linkDoi: 'https://aclanthology.org/2022.findings-naacl.98/',
    pdfLink: '',
    researchProblem:
      'Multilingual models underperform on Bangla due to limited vocabulary coverage and scarce task-specific benchmarks.',
    previousFindings:
      'mBERT and XLM-R improved cross-lingual transfer, yet Bangla NER and sentiment tasks remained behind high-resource languages.',
    theoriesHypothesis:
      'ELECTRA-style replaced token detection trained on a large clean Bangla corpus will outperform masked language models.',
    dataSourcesCollection:
      'Bangla2B+ corpus scraped from 110 popular Bangla websites (27.5 GB cleaned text) and 4 BLUB benchmark datasets.',
    analysisMethods:
      'Pretrained ELECTRA discriminator (BanglaBERT) and fine-tuned across sentiment, NLI, NER, and QA benchmarks.',
    findings:
      'Achieved state-of-the-art scores across BLUB tasks, beating mBERT by over 6% average accuracy.',
    futureResearch:
      'Expand to regional Bangla dialects, code-mixed Banglish text, and longer-context document tasks.',
    limitations:
      'Formal news text dominates the pretraining corpus; social media slang and regional dialects are underrepresented.',
    researchGap:
      'বাংলা আঞ্চলিক ভাষা এবং সোশ্যাল মিডিয়ার Banglish টেক্সটে pretrained model-এর পারফরম্যান্স এখনো পর্যাপ্ত নয়।',
    myIdea:
      'Build a Comilla/Noakhali/Chattogram dialect sentiment dataset and evaluate domain-adaptive pretraining on BanglaBERT.',
    decision: 'Yes',
  },
  {
    id: 'SAMPLE-002',
    dateAdded: '2026-10-19',
    title: 'Lightweight Deep Learning for Early Detection of Rice Leaf Diseases on Edge Devices',
    authors: 'M. Rahman, S. Akter, K. Hossain',
    year: '2024',
    journal: 'Computers and Electronics in Agriculture',
    linkDoi: 'https://doi.org/10.1016/j.compag.2024.00001',
    pdfLink: '',
    researchProblem:
      'Farmers need fast offline disease diagnosis on low-cost smartphones without constant cloud connectivity.',
    previousFindings:
      'Heavy CNN architectures (ResNet-101, DenseNet) reach >95% accuracy but exceed memory limits on budget phones.',
    theoriesHypothesis:
      'Structured pruning combined with knowledge distillation preserves accuracy while cutting inference latency under 100 ms.',
    dataSourcesCollection:
      '5,400 smartphone photos of rice leaves collected across 3 Bangladeshi districts under varied lighting.',
    analysisMethods:
      'Teacher-student distillation from EfficientNet-B4 to MobileNetV3-Small with INT8 quantization.',
    findings:
      'Compressed model reached 93.8% F1 score with a 4.2 MB model size and 68 ms CPU inference.',
    futureResearch:
      'Test multi-disease co-infection cases and evaluate robustness across seasonal weather shifts.',
    limitations:
      'Single-leaf centered images only; cluttered field backgrounds reduce recall by ~7%.',
    researchGap:
      'Limited real-world evaluation when multiple leaf diseases overlap in dense, noisy field photographs.',
    myIdea:
      'Use YOLOv8-nano segmentation before classification and test on real Android phones with Bangla voice feedback.',
    decision: 'Maybe',
  },
  {
    id: 'SAMPLE-003',
    dateAdded: '2026-11-02',
    title: 'Explainable Federated Learning for Privacy-Preserving Hospital Readmission Prediction',
    authors: 'A. Chowdhury, N. Islam, R. Karim',
    year: '2025',
    journal: 'IEEE Journal of Biomedical and Health Informatics',
    linkDoi: 'https://doi.org/10.1109/JBHI.2025.00012',
    pdfLink: '',
    researchProblem:
      'Hospitals cannot centralize patient records due to privacy rules, yet isolated models generalize poorly.',
    previousFindings:
      'Standard FedAvg struggles with non-IID clinical distributions and provides black-box predictions doctors distrust.',
    theoriesHypothesis:
      'Personalized federated layers paired with SHAP explanations improve both calibration and clinician adoption.',
    dataSourcesCollection:
      'Simulated 6-hospital federation using de-identified EHR records (48,200 admissions).',
    analysisMethods:
      'FedProx + personalized classification heads, evaluated with AUROC, Brier score, and clinician usability survey.',
    findings:
      'Improved AUROC from 0.74 to 0.81 on minority hospitals while preserving differential privacy (ε = 2.0).',
    futureResearch:
      'Validate on live multi-center deployments and handle missing lab features dynamically.',
    limitations:
      'Communication overhead increased 2.3× when aggregating SHAP attribution summaries.',
    researchGap:
      'No low-bandwidth protocol exists to share clinician-trusted explanations alongside federated weight updates.',
    myIdea:
      'Investigate sparse top-k feature attribution compression for rural clinic nodes.',
    decision: 'Yes',
  },
  {
    id: 'SAMPLE-004',
    dateAdded: '2026-11-18',
    title: 'Energy-Aware Task Offloading in Smart Campus IoT Networks Using Deep Reinforcement Learning',
    authors: 'T. Ahmed, F. Begum',
    year: '2023',
    journal: 'Internet of Things Journal',
    linkDoi: 'https://doi.org/10.1109/JIOT.2023.00045',
    pdfLink: '',
    researchProblem:
      'Battery-powered campus sensors drain quickly when streaming raw video and air-quality telemetry.',
    previousFindings:
      'Static threshold offloading cannot adapt to sudden network congestion during class transitions.',
    theoriesHypothesis:
      'Multi-agent PPO adapts offloading ratios dynamically to balance latency deadlines and battery life.',
    dataSourcesCollection:
      'Discrete-event simulation modeled after 120 campus sensor nodes over 30 academic days.',
    analysisMethods:
      'Multi-agent PPO compared against greedy local execution and round-robin fog offloading.',
    findings:
      'Extended average battery lifetime by 31% while keeping 95th-percentile latency under 180 ms.',
    futureResearch:
      'Run physical hardware-in-the-loop trials using Raspberry Pi and LoRaWAN gateways.',
    limitations:
      'Assumed stable Wi-Fi signal strength indoors and omitted packet-loss recovery energy cost.',
    researchGap:
      'Few studies validate DRL task offloading under intermittent campus power outages and packet loss.',
    myIdea:
      'Compare lightweight Q-learning vs. PPO on a small ESP32 testbed.',
    decision: 'Not decided',
  },
  {
    id: 'SAMPLE-005',
    dateAdded: '2026-12-01',
    title: 'Comparative Survey of Static Code Analysis Tools for Detecting SQL Injection in PHP Apps',
    authors: 'J. Patel, L. Chen',
    year: '2021',
    journal: 'Journal of Systems and Software',
    linkDoi: 'https://doi.org/10.1016/j.jss.2021.00088',
    pdfLink: '',
    researchProblem:
      'Student and SME web projects frequently deploy vulnerable PHP code despite mature linting tools.',
    previousFindings:
      'Taint analysis tools catch many injection paths but trigger high false-positive rates on custom frameworks.',
    theoriesHypothesis:
      'Combining AST taint rules with framework-specific sink signatures lowers false alarms.',
    dataSourcesCollection:
      '22 open-source PHP repositories seeded with 140 verified SQLi vulnerabilities.',
    analysisMethods:
      'Precision, recall, and scan-time benchmarking across 5 open-source analyzers.',
    findings:
      'Best single analyzer achieved 82% recall at 54% precision; ensemble voting raised precision to 76%.',
    futureResearch:
      'Benchmark LLM-assisted static review on modern Laravel and Node.js applications.',
    limitations:
      'Focuses exclusively on legacy PHP 7 apps without modern ORM protections.',
    researchGap:
      'Outdated focus on raw PHP queries; modern ORM misconfigurations remain under-benchmarked.',
    myIdea:
      'Not closely aligned with my core thesis topic; keep only for background reference.',
    decision: 'No',
  },
];
