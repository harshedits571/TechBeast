import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../lib/firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc,
  setDoc, 
  updateDoc, 
  deleteDoc, 
  addDoc, 
  query, 
  orderBy,
  onSnapshot 
} from 'firebase/firestore';
import { 
  Gift, 
  Trophy, 
  Users,
  Sparkles, 
  RotateCw, 
  Plus, 
  Trash2, 
  Save, 
  Printer, 
  Download, 
  Search, 
  Phone, 
  CheckCircle, 
  X, 
  Volume2, 
  VolumeX, 
  Send, 
  QrCode, 
  Calendar, 
  Check, 
  Clock, 
  FileText,
  ExternalLink,
  ChevronRight,
  Maximize2,
  Minimize2,
  Tv,
  ArrowRight,
  ShieldCheck,
  Hash,
  PartyPopper,
  Crown,
  Star,
  Copy,
  MessageCircle,
  Camera, 
  Image as ImageIcon,
  Eye,
  Edit2
} from 'lucide-react';
import { getNextLuckyDrawTicketNumber, getCurrentTicketSequence, updateTicketSequence, formatTicketNumber, extractTicketSeq } from '../../utils/luckyDrawSequence';
import ImageUpload from '../../components/admin/ImageUpload';
import { deleteCloudinaryImage } from '../../utils/cloudinary';
import { useSecurityPin } from '../../contexts/SecurityPinContext';

interface GiveawayPrize {
  id: string;
  rank: number;
  title: string;
  subtitle: string;
  icon?: string;
}

interface GiveawayConfig {
  activeCampaignId: string;
  campaignName: string;
  subtitle: string;
  status: 'active' | 'paused' | 'completed';
  drawDate: string;
  drawTime: string;
  roundNumber: number;
  storePin?: string;
  prizes: GiveawayPrize[];
  rules: string[];
}

interface GiveawayEntry {
  id: string;
  ticketNumber: string;
  campaignId: string;
  campaignName?: string;
  roundNumber: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  place: string;
  billNumber: string;
  itemPurchased: string;
  purchaseDate: string;
  createdAt: string;
  isWinner?: boolean;
  prizeWon?: string | null;
  verified?: boolean;
}

interface WinnerRecord {
  id?: string;
  ticketNumber: string;
  customerName: string;
  customerPhone: string;
  place: string;
  billNumber?: string;
  itemPurchased: string;
  prizeWon: string;
  rank: number;
  roundNumber: number;
  campaignName: string;
  drawnAt: string;
  photos?: string[];
  photoUrl?: string;
}

const DEFAULT_CONFIG: GiveawayConfig = {
  activeCampaignId: 'round_1',
  campaignName: 'Tech Beast In-Store Mega Lucky Draw',
  subtitle: 'Exclusive Giveaway for our Valued Store Customers! Buy & Win Exciting Gifts.',
  status: 'active',
  drawDate: 'End of Month',
  drawTime: '7:00 PM',
  roundNumber: 1,
  storePin: '7890',
  prizes: [
    { id: '1', rank: 1, title: 'RGB Mechanical Gaming Keyboard & Mouse Kit', subtitle: '1st Grand Prize', icon: '🥇' },
    { id: '2', rank: 2, title: '500GB High-Speed NVMe M.2 SSD', subtitle: '2nd Prize', icon: '🥈' },
    { id: '3', rank: 3, title: 'Tech Beast Heavy Duty Gaming Headset', subtitle: '3rd Prize', icon: '🥉' },
    { id: '4', rank: 4, title: 'Mega 8-Item Tech Beast Accessories Pack', subtitle: '4th Prize', icon: '🎁' }
  ],
  rules: [
    'Valid exclusively for customers who purchased from Tech Beast store.',
    'A valid invoice / bill number is required for entry verification.',
    'Winners must present their physical store bill to claim prizes.',
    'Winners will be selected live via our automated lucky wheel draw.'
  ]
};

// Web Audio API Synthesizer for live tick and fanfare sound effects
const playSoundEffect = (type: 'tick' | 'win' | 'start' | 'slow_tick') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(850, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.025);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.025);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } else if (type === 'slow_tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(700, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } else if (type === 'start') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(950, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.35, ctx.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + idx * 0.1 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.1);
        osc.stop(ctx.currentTime + idx * 0.1 + 0.5);
      });
    }
  } catch (e) {
    // Audio fallback
  }
};

// Luxury Professional 2-Tone Alternating Palette (Obsidian Black & Graphite Steel)
const LUXURY_SLICES = [
  '#131823', // Midnight Obsidian
  '#1e2538', // Dark Titanium Slate
  '#131823', // Midnight Obsidian
  '#252d42', // Deep Graphite
  '#131823', // Midnight Obsidian
  '#1f283c'  // Steel Slate
];

export default function AdminLuckyDraw() {
  const { confirmWithPin } = useSecurityPin();
  const [activeTab, setActiveTab] = useState<'wheel' | 'entries' | 'standee' | 'winners' | 'campaign'>('wheel');
  const [config, setConfig] = useState<GiveawayConfig>(DEFAULT_CONFIG);
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  const [pastWinners, setPastWinners] = useState<WinnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Full Screen / Full Stage View
  const [isBigScreenMode, setIsBigScreenMode] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterContest, setFilterContest] = useState<string>('current');

  // Winners Archive WhatsApp Dispatcher State
  const [showWinnersWhatsAppModal, setShowWinnersWhatsAppModal] = useState(false);
  const [sentWinnerIds, setSentWinnerIds] = useState<string[]>([]);
  const [winnersRoundFilter, setWinnersRoundFilter] = useState<string>('all');

  // Winner Photos Management State
  const [editingWinnerPhoto, setEditingWinnerPhoto] = useState<WinnerRecord | null>(null);
  const [winnerPhotoList, setWinnerPhotoList] = useState<string[]>([]);
  const [isSavingWinnerPhotos, setIsSavingWinnerPhotos] = useState(false);

  // Add / Restore Winner Modal State
  const [showAddWinnerModal, setShowAddWinnerModal] = useState(false);
  const [winnerSourceMode, setWinnerSourceMode] = useState<'from_entry' | 'manual'>('from_entry');
  const [selectedEntryId, setSelectedEntryId] = useState<string>('');
  const [winnerTicketNumber, setWinnerTicketNumber] = useState('');
  const [winnerCustomerName, setWinnerCustomerName] = useState('');
  const [winnerCustomerPhone, setWinnerCustomerPhone] = useState('');
  const [winnerPlace, setWinnerPlace] = useState('Hubli');
  const [winnerBillNumber, setWinnerBillNumber] = useState('');
  const [winnerItemPurchased, setWinnerItemPurchased] = useState('Used Laptop');
  const [winnerPrizeWon, setWinnerPrizeWon] = useState('');
  const [winnerRank, setWinnerRank] = useState<number>(1);
  const [winnerCampaignName, setWinnerCampaignName] = useState('');
  const [winnerRoundNumber, setWinnerRoundNumber] = useState<number>(1);
  const [winnerDrawnAt, setWinnerDrawnAt] = useState('');
  const [isSavingWinner, setIsSavingWinner] = useState(false);

  // Edit Winner Modal State
  const [editingWinnerRecord, setEditingWinnerRecord] = useState<WinnerRecord | null>(null);
  const [isSavingEditWinner, setIsSavingEditWinner] = useState(false);

  // Launch New Contest Event Modal
  const [showNewContestModal, setShowNewContestModal] = useState(false);
  const [newContestName, setNewContestName] = useState('');
  const [newContestDrawDate, setNewContestDrawDate] = useState('End of Month');
  const [newContestDrawTime, setNewContestDrawTime] = useState('7:00 PM');

  // Manual Add Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [isAddingEntry, setIsAddingEntry] = useState(false);
  const [isCreatingContest, setIsCreatingContest] = useState(false);
  const [isUpdatingSeq, setIsUpdatingSeq] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustPlace, setNewCustPlace] = useState('');
  const [newBillNo, setNewBillNo] = useState('');
  const [newItemPurchased, setNewItemPurchased] = useState('Used Laptop');

  // Ticket Serial Sequence State
  const [currentSeq, setCurrentSeq] = useState<number>(1000);
  const [editingSeq, setEditingSeq] = useState<string>('1001');

  // Wheel Visual Density Test / Ephemeral Preview State (Zero Firebase Impact)
  const [previewEntryCount, setPreviewEntryCount] = useState<number | null>(null);
  const [customPreviewInput, setCustomPreviewInput] = useState<string>('50');

  // Realistic Wheel Canvas State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bigScreenCanvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedPrizeRank, setSelectedPrizeRank] = useState<number>(1);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentWinner, setCurrentWinner] = useState<WinnerRecord | null>(null);
  const [winningEntry, setWinningEntry] = useState<GiveawayEntry | null>(null);
  const [revealFullPhone, setRevealFullPhone] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Animation angle & needle tracking
  const wheelAngleRef = useRef<number>(0);
  const needleAngleRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);
  const lastTickSliceRef = useRef<number>(-1);

  const standeePrintRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Fetch initial config, entries, winners
  const fetchData = async (showLoad = true) => {
    if (showLoad) setLoading(true);

    // 1. Config
    try {
      const configDoc = await getDoc(doc(db, 'giveaway_config', 'activeCampaign'));
      if (configDoc.exists()) {
        const loadedConfig = { ...DEFAULT_CONFIG, ...configDoc.data() } as GiveawayConfig;
        setConfig(loadedConfig);
      } else {
        setConfig(DEFAULT_CONFIG);
      }
    } catch (err) {
      console.warn("Giveaway config fetch note:", err);
      setConfig(DEFAULT_CONFIG);
    }

    // 2. Entries
    try {
      let entriesList: GiveawayEntry[] = [];
      try {
        const q = query(collection(db, 'giveaway_entries'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        entriesList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as GiveawayEntry[];
      } catch {
        const snap = await getDocs(collection(db, 'giveaway_entries'));
        entriesList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as GiveawayEntry[];
        entriesList.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      }
      setEntries(entriesList);
    } catch (err) {
      console.warn("Giveaway entries fetch note:", err);
      setEntries([]);
    }

    // 3. Winners
    try {
      let winnersList: WinnerRecord[] = [];
      try {
        const q = query(collection(db, 'giveaway_winners'), orderBy('drawnAt', 'desc'));
        const snap = await getDocs(q);
        winnersList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as WinnerRecord[];
      } catch {
        const snap = await getDocs(collection(db, 'giveaway_winners'));
        winnersList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as WinnerRecord[];
        winnersList.sort((a, b) => new Date(b.drawnAt || 0).getTime() - new Date(a.drawnAt || 0).getTime());
      }
      setPastWinners(winnersList);
    } catch (err) {
      console.warn("Giveaway winners fetch note:", err);
      setPastWinners([]);
    }

    // 4. Ticket Sequence
    try {
      const nextSeq = await getCurrentTicketSequence();
      setCurrentSeq(nextSeq);
      setEditingSeq(String(nextSeq).padStart(4, '0'));
    } catch (err) {
      console.warn("Giveaway ticket sequence fetch note:", err);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();

    // Set up real-time live sync for giveaway entries & auto-advance next ticket number
    const qEntries = query(collection(db, 'giveaway_entries'), orderBy('createdAt', 'desc'));
    const unsubEntries = onSnapshot(qEntries, (snap) => {
      const entriesList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as GiveawayEntry[];
      setEntries(entriesList);

      // Automatically compute and update next sequence number in real-time
      let maxSeq = 0;
      entriesList.forEach(item => {
        const num = extractTicketSeq(item.ticketNumber);
        if (num > maxSeq && num < 20000) {
          maxSeq = num;
        }
      });
      const nextNumber = maxSeq + 1;
      setCurrentSeq(nextNumber);
      setEditingSeq(String(nextNumber).padStart(4, '0'));
    }, (err) => console.warn("Live giveaway entries sync:", err));

    // Set up real-time live sync for ticket counter
    const unsubCounter = onSnapshot(doc(db, 'giveaway_config', 'ticketCounter'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        let configuredSeq = 0;
        if (typeof data?.nextSeq === 'number' && data.nextSeq >= 1) {
          configuredSeq = data.nextSeq;
        } else if (typeof data?.currentSeq === 'number' && data.currentSeq >= 0) {
          configuredSeq = data.currentSeq + 1;
        }
        if (configuredSeq > 0) {
          setCurrentSeq(prev => {
            const val = Math.max(prev, configuredSeq);
            setEditingSeq(String(val).padStart(4, '0'));
            return val;
          });
        }
      }
    }, (err) => console.warn("Live ticket counter sync:", err));

    // Set up real-time live sync for giveaway winners
    const qWinners = query(collection(db, 'giveaway_winners'), orderBy('drawnAt', 'desc'));
    const unsubWinners = onSnapshot(qWinners, (snap) => {
      const winnersList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as WinnerRecord[];
      setPastWinners(winnersList);
    }, (err) => console.warn("Live giveaway winners sync:", err));

    return () => {
      unsubEntries();
      unsubCounter();
      unsubWinners();
    };
  }, []);

  // Helper to match an entry with current active contest
  const matchesCurrentContest = (e: GiveawayEntry) => {
    if (e.campaignId && config.activeCampaignId && e.campaignId === config.activeCampaignId) return true;
    if (e.campaignName && config.campaignName && e.campaignName.trim().toLowerCase() === config.campaignName.trim().toLowerCase()) return true;
    if (!e.campaignId && !e.campaignName && (e.roundNumber || 1) === (config.roundNumber || 1)) return true;
    return false;
  };

  // Eligible pool for the current active contest (unwon entries in current contest)
  const eligiblePool = entries.filter(e => {
    const isCurrent = matchesCurrentContest(e);
    const notAlreadyWon = !e.isWinner;
    return isCurrent && notAlreadyWon;
  });

  // Current selected prize
  const selectedPrize = config.prizes?.find(p => p.rank === selectedPrizeRank) || config.prizes?.[0] || {
    id: '1',
    rank: 1,
    title: '1st Grand Prize',
    subtitle: '1st Prize'
  };

  // Winners in current contest
  const currentContestWinners = pastWinners.filter(w => {
    if (w.campaignName && config.campaignName && w.campaignName.trim().toLowerCase() === config.campaignName.trim().toLowerCase()) return true;
    if (!w.campaignName && (w.roundNumber || 1) === (config.roundNumber || 1)) return true;
    return false;
  });
  const currentRoundWinners = currentContestWinners;

  // Unique contest events for filter
  const uniqueContestEvents = Array.from(
    new Set(
      entries
        .map(e => e.campaignName || (e.roundNumber ? `Round #${e.roundNumber}` : null))
        .filter(Boolean)
    )
  ) as string[];

  // Realistic Sample Pool Generator for Ephemeral Visual Preview (Zero Database Writes)
  const generateMockEntries = (count: number, roundNum = 1): GiveawayEntry[] => {
    const sampleNames = [
      'Rahul Sharma', 'Sneha Patil', 'Mohammed Zaid', 'Priya Kulkarni', 'Amit Verma',
      'Ananya Hegde', 'Karthik Rao', 'Farhan Khan', 'Divya Nayak', 'Rohan Deshmukh',
      'Pooja Shetty', 'Aditya Joshi', 'Deepa Goudar', 'Suresh Hiremath', 'Megha Shinde',
      'Varun Kamath', 'Shweta Kadam', 'Nikhil Pujari', 'Ayesha Siddiqui', 'Vinay Kumar',
      'Keerthi Prabhu', 'Arun Angadi', 'Savitri Hallur', 'Tanveer Ahmed', 'Pallavi Patil',
      'Chetan Biradar', 'Soumya Pai', 'Mahesh Bellad', 'Kavya Dharwad', 'Praveen Desai',
      'Geeta Hubli', 'Santosh Badiger', 'Afrin Banu', 'Girish Koliwad', 'Radha Joshi',
      'Manoj Hubballi', 'Neha Kulkarni', 'Abhishek Saraf', 'Shruti Nayak', 'Darshan Gowda',
      'Harish Meti', 'Rupa Kembhavi', 'Imran Soudagar', 'Chaitra Patil', 'Ganesh Kotian',
      'Preeti Navalur', 'Naveen Doddamani', 'Jyoti Morab', 'Basavaraj Kattimani', 'Vidya Sankeshwar',
      'Manjunath Javali', 'Reshma Nadaf', 'Sachin Kalghatgi', 'Rekha Hiremath', 'Prashant Hosmani',
      'Swati Kavathekar', 'Sameer Shaikh', 'Archana Bhat', 'Sunil Unkal', 'Akshata Karwar',
      'Yogesh Kuntoji', 'Savita Toravi', 'Altaf Patel', 'Roopa Kulkarni', 'Kiran Hubli',
      'Bhavana Shirahatti', 'Mustaq Sayed', 'Shubha Rayar', 'Mallikarjun Gasti', 'Netra Savanur',
      'Ravi Kundgol', 'Lakshmi Bengeri', 'Junaid Jamadar', 'Anuradha Ron', 'Pradeep Hangal',
      'Shalini Alnavar', 'Nadeem Tamboli', 'Rashmi Byadgi', 'Ramesh Shiggaon', 'Kusuma Haveri',
      'Venkatesh Joshi', 'Zeenat Khan', 'Chandru Badiger', 'Asha Katti', 'Guruprasanna G',
      'Anita Hegde', 'Sadiq Bagalkot', 'Poornima Patil', 'Deepak Maratha', 'Mamata Deshpande',
      'Raghavendra Rao', 'Zoya Sheikh', 'Kiran Kumar', 'Sangeeta Bellad', 'Vijay Hiremath',
      'Kavita Joshi', 'Anand Kulkarni', 'Tasneem Kausar', 'Rakesh Shetty', 'Shilpa Nayak'
    ];

    return Array.from({ length: count }, (_, idx) => {
      const seq = (idx + 1).toString().padStart(4, '0');
      const name = sampleNames[idx % sampleNames.length] || `Customer ${idx + 1}`;
      return {
        id: `mock-preview-entry-${idx + 1}`,
        ticketNumber: `TB-LUCKY-${seq}`,
        campaignId: 'preview_mode',
        campaignName: 'Visual Preview Mode',
        roundNumber: roundNum,
        customerName: name,
        customerPhone: '9876543210',
        customerEmail: `customer${idx + 1}@example.com`,
        place: idx % 2 === 0 ? 'Hubli' : 'Dharwad',
        billNumber: `DEMO-${2025000 + idx}`,
        itemPurchased: idx % 3 === 0 ? 'Gaming Laptop' : idx % 3 === 1 ? 'NVMe SSD 1TB' : 'Mechanical Keyboard',
        purchaseDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        isWinner: false,
      };
    });
  };

  // -------------------------------------------------------------------
  // HIGH-END LUXURY WHEEL CANVAS RENDERING
  // -------------------------------------------------------------------
  const drawWheelOnCanvas = (canvas: HTMLCanvasElement | null, angle: number, needleOffset = 0) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 32;

    ctx.clearRect(0, 0, size, size);

    // Items on the wheel (uses ephemeral preview entries when preview mode is active)
    const items = previewEntryCount !== null
      ? generateMockEntries(previewEntryCount, config.roundNumber || 1)
      : eligiblePool.length > 0
      ? eligiblePool
      : [
        { ticketNumber: 'TB-LUCKY-0001', customerName: 'Waiting For' },
        { ticketNumber: 'TB-LUCKY-0002', customerName: 'Store Entries' },
        { ticketNumber: 'TB-LUCKY-0003', customerName: 'Counter Scan' },
        { ticketNumber: 'TB-LUCKY-0004', customerName: 'QR Code' },
        { ticketNumber: 'TB-LUCKY-0005', customerName: 'To Join' },
        { ticketNumber: 'TB-LUCKY-0006', customerName: 'Lucky Draw' }
      ];

    const numSlices = items.length;
    const sliceAngle = (2 * Math.PI) / numSlices;

    // 1. Outer Dark Bezel with Subtle Gold Rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, radius + 20, 0, 2 * Math.PI);
    ctx.fillStyle = '#0a0d14';
    ctx.shadowColor = '#000000cc';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ca8a04'; // Refined Metallic Gold
    ctx.stroke();
    ctx.restore();

    // 2. Outer Chrome Pegs
    const numPegs = Math.max(numSlices * 2, 20);
    for (let i = 0; i < numPegs; i++) {
      const pegAngle = angle + (i * (2 * Math.PI / numPegs));
      const px = center + (radius + 10) * Math.cos(pegAngle);
      const py = center + (radius + 10) * Math.sin(pegAngle);
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#e2e8f0';
      ctx.fill();
    }

    // 3. Draw Slices (Refined 2-tone professional tones)
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);

    for (let i = 0; i < numSlices; i++) {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      // Alternating luxury colors
      ctx.fillStyle = LUXURY_SLICES[i % LUXURY_SLICES.length];
      ctx.fill();

      // Subtle Gold Dividing Pinstripe
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ca8a0440';
      ctx.stroke();

      // Slice Typography
      ctx.save();
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';

      const item = items[i];

      // Dynamic sizing based on number of slices
      const isCrowded = numSlices > 16;
      const isVeryCrowded = numSlices > 28;
      const isSuperCrowded = numSlices > 45;

      const maxChars = isSuperCrowded ? 9 : isVeryCrowded ? 11 : isCrowded ? 13 : 18;
      const rawName = item.customerName || 'Customer';
      const displayName = rawName.length > maxChars 
        ? rawName.slice(0, maxChars - 1) + '…' 
        : rawName;

      const nameFontSize = isSuperCrowded ? 8.5 : isVeryCrowded ? 10 : isCrowded ? 11 : 13;
      const ticketFontSize = isSuperCrowded ? 7 : isVeryCrowded ? 8 : isCrowded ? 9 : 10;

      // 1. Primary Line: Customer Name (Prominent, Bold & White)
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${nameFontSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(displayName, radius - 20, isSuperCrowded ? -1 : -2);
      
      // 2. Secondary Line: Ticket Number (Smaller below)
      ctx.font = `600 ${ticketFontSize}px "Plus Jakarta Sans", monospace, sans-serif`;
      ctx.fillStyle = '#fbbf24'; // Champagne Gold
      ctx.shadowBlur = 2;
      ctx.fillText(`${item.ticketNumber}`, radius - 20, isSuperCrowded ? 7 : isVeryCrowded ? 8 : 11);

      ctx.restore();
    }

    ctx.restore();

    // 4. Central Hub (Polished Dark Metal & Gold Ring)
    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, 46, 0, 2 * Math.PI);
    ctx.fillStyle = '#090d16';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ca8a04';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(center, center, 36, 0, 2 * Math.PI);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TB', center, center);
    ctx.restore();

    // 5. Precision Top Pointer Needle
    ctx.save();
    ctx.translate(center, 22);
    ctx.rotate(needleOffset);
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.lineTo(-13, -4);
    ctx.lineTo(13, -4);
    ctx.closePath();
    ctx.fillStyle = '#eab308';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Pivot
    ctx.beginPath();
    ctx.arc(0, -4, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#854d0e';
    ctx.fill();
    ctx.restore();
  };

  const drawWheel = (angle: number, needleOffset = 0) => {
    drawWheelOnCanvas(canvasRef.current, angle, needleOffset);
    drawWheelOnCanvas(bigScreenCanvasRef.current, angle, needleOffset);
  };

  useEffect(() => {
    drawWheel(wheelAngleRef.current, needleAngleRef.current);
  }, [eligiblePool, previewEntryCount, isBigScreenMode]);

  // -------------------------------------------------------------------
  // MULTI-STAGE CELEBRATION CONFETTI & FIREWORKS CANNONS
  // -------------------------------------------------------------------
  const triggerWinnerCelebration = async () => {
    try {
      const confettiModule = await import('canvas-confetti').catch(() => null);
      const fireConfetti = confettiModule?.default || (window as any).confetti;
      if (!fireConfetti) return;

      // Stage 1: Big Center Golden & Emerald Explosion
      fireConfetti({
        particleCount: 160,
        spread: 100,
        origin: { y: 0.55 },
        colors: ['#f59e0b', '#fbbf24', '#fde047', '#10b981', '#3b82f6', '#ec4899', '#ffffff']
      });

      // Stage 2: Dual Left & Right Side Cannons
      setTimeout(() => {
        fireConfetti({
          particleCount: 90,
          angle: 60,
          spread: 80,
          origin: { x: 0.05, y: 0.7 },
          colors: ['#fbbf24', '#f59e0b', '#10b981', '#ffffff']
        });
        fireConfetti({
          particleCount: 90,
          angle: 120,
          spread: 80,
          origin: { x: 0.95, y: 0.7 },
          colors: ['#fbbf24', '#f59e0b', '#3b82f6', '#ffffff']
        });
      }, 300);

      // Stage 3: High Fireworks Rain Burst
      setTimeout(() => {
        fireConfetti({
          particleCount: 110,
          spread: 130,
          startVelocity: 45,
          origin: { y: 0.35 },
          colors: ['#fbbf24', '#fde047', '#e11d48', '#a855f7', '#ffffff']
        });
      }, 700);
    } catch (e) {
      // Confetti fallback
    }
  };

  // -------------------------------------------------------------------
   // REALISTIC WHEEL PHYSICS ENGINE
   // -------------------------------------------------------------------
   const startRealisticSpin = () => {
    const isPreviewSpin = previewEntryCount !== null;
    const poolToSpin = isPreviewSpin
      ? generateMockEntries(previewEntryCount, config.roundNumber || 1)
      : eligiblePool;

    if (poolToSpin.length === 0) {
      alert("No eligible participants in this round to spin!");
      return;
    }
    if (isSpinning) return;

    setIsSpinning(true);
    setCurrentWinner(null);
    setWinningEntry(null);
    if (soundEnabled) playSoundEffect('start');


    // 1. Pick a truly random winner from the pool
    const winnerIndex = Math.floor(Math.random() * poolToSpin.length);
    const targetWinner = poolToSpin[winnerIndex];

    // Calculate target angle so the 12 o'clock needle (270° / 1.5π) lands precisely on winnerIndex slice center
    const numSlices = poolToSpin.length;
    const sliceAngle = (2 * Math.PI) / numSlices;
    const pointerAngle = 1.5 * Math.PI; // Top pointer is at 270 degrees
    const sliceCenter = winnerIndex * sliceAngle + sliceAngle / 2;
    
    // 10 Full 360° Rotations (20 * Math.PI) for realistic long spin
    const extraRotations = 10 * 2 * Math.PI;
    const currentAngle = wheelAngleRef.current;
    
    // Exact target final angle
    const targetAngle = currentAngle + extraRotations + (pointerAngle - sliceCenter - (currentAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

    const startTime = performance.now();
    const duration = 11200; // 11.2 seconds of realistic gradual deceleration

    // Quintic Ease-Out Curve: Starts fast, decelerates, and in the last 3-4s slowly crawls slice-by-slice!
    const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuint(progress);

      const newAngle = currentAngle + (targetAngle - currentAngle) * easedProgress;
      wheelAngleRef.current = newAngle;

      // Calculate slice under needle & needle mechanical deflection
      const currentSlice = Math.floor(((pointerAngle - (newAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / sliceAngle);
      
      const sliceFraction = (((pointerAngle - (newAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) % sliceAngle) / sliceAngle;
      let needleDeflect = 0;
      if (sliceFraction < 0.25) {
        needleDeflect = -0.18 * Math.sin((sliceFraction / 0.25) * Math.PI);
      }
      needleAngleRef.current = needleDeflect;

      drawWheel(newAngle, needleDeflect);

      // Sound Tick Tracker on slice boundaries
      if (currentSlice !== lastTickSliceRef.current) {
        lastTickSliceRef.current = currentSlice;
        if (soundEnabled && progress < 0.99) {
          if (progress > 0.85) {
            playSoundEffect('slow_tick');
          } else {
            playSoundEffect('tick');
          }
        }
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Spin finished! Winner selected!
        setIsSpinning(false);
        needleAngleRef.current = 0;
        drawWheel(newAngle, 0);
        setWinningEntry(targetWinner);

        const winnerRecord: WinnerRecord = {
          ticketNumber: targetWinner.ticketNumber,
          customerName: targetWinner.customerName,
          customerPhone: targetWinner.customerPhone,
          place: targetWinner.place,
          billNumber: targetWinner.billNumber,
          itemPurchased: targetWinner.itemPurchased,
          prizeWon: selectedPrize.title,
          rank: selectedPrize.rank,
          roundNumber: config.roundNumber || 1,
          campaignName: isPreviewSpin ? `[TEST PREVIEW] ${config.campaignName}` : config.campaignName,
          drawnAt: new Date().toISOString()
        };

        setCurrentWinner(winnerRecord);
        if (soundEnabled) playSoundEffect('win');
        triggerWinnerCelebration();
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  // Confirm Winner & Advance to Next Prize (1st -> 2nd -> 3rd -> 4th...)
  const handleConfirmWinnerAndNext = async () => {
    if (!currentWinner || !winningEntry) return;

    try {
      // 1. Record winner to giveaway_winners
      await addDoc(collection(db, 'giveaway_winners'), currentWinner);

      // 2. Mark entry as won so they are excluded from subsequent spins
      await updateDoc(doc(db, 'giveaway_entries', winningEntry.id), {
        isWinner: true,
        prizeWon: currentWinner.prizeWon
      });

      showToast(`Recorded winner: ${currentWinner.customerName} for ${selectedPrize.subtitle}!`);

      // 3. Automatically advance to next prize rank (1st -> 2nd -> 3rd)
      const nextRank = selectedPrizeRank + 1;
      const nextPrizeExists = config.prizes?.some(p => p.rank === nextRank);
      if (nextPrizeExists) {
        setSelectedPrizeRank(nextRank);
      }

      setCurrentWinner(null);
      setWinningEntry(null);
      fetchData(false);
    } catch (err) {
      console.error(err);
      showToast("Failed to record winner");
    }
  };

  // Helper to format winner WhatsApp message
  const getWinnerWhatsAppMessage = (winner: WinnerRecord) => {
    const contestTitle = winner.campaignName || config.campaignName || `Round #${winner.roundNumber || 1}`;
    return [
      `🎉 *CONGRATULATIONS ${winner.customerName.toUpperCase()}!* 🏆`,
      ``,
      `You are the *OFFICIAL WINNER* in the *${contestTitle}*!`,
      ``,
      `🎁 *Prize Won:* ${winner.prizeWon}`,
      `🎟️ *Winning Ticket No:* ${winner.ticketNumber}`,
      `📌 *Invoice / Bill:* ${winner.billNumber || 'Store Invoice'}`,
      `🛍️ *Item Purchased:* ${winner.itemPurchased || 'Laptop / PC'}`,
      ``,
      `📍 *Prize Collection:*`,
      `Please visit the *Tech Beast Store, Hubli* with your original purchase bill to collect your prize!`,
      ``,
      `📞 *Store Helpline / WhatsApp:* +91 95352 25266`,
      `Thank you for being a valued customer of Tech Beast! 🚀`
    ].join('\n');
  };

  // Send WhatsApp Congratulations from Spin Modal
  const handleSendWinnerWhatsApp = () => {
    if (!currentWinner) return;
    handleSendIndividualWinnerWhatsApp(currentWinner);
  };

  // Send WhatsApp to individual winner from archive
  const handleSendIndividualWinnerWhatsApp = (winner: WinnerRecord) => {
    const cleanPhone = (winner.customerPhone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      showToast("No valid phone number found for this winner");
      return;
    }
    const msg = getWinnerWhatsAppMessage(winner);
    const formattedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    
    const wKey = winner.id || winner.ticketNumber;
    setSentWinnerIds(prev => prev.includes(wKey) ? prev : [...prev, wKey]);
    showToast(`Opening WhatsApp for ${winner.customerName}...`);
  };

  // Delete winner from database & auto-delete photos from Cloudinary (Protected with 4-Digit Security PIN)
  const handleDeleteWinner = (winner: WinnerRecord) => {
    if (!winner.id) {
      showToast("Cannot delete winner without ID");
      return;
    }

    confirmWithPin({
      title: "Delete Lucky Draw Winner",
      itemName: `${winner.customerName || 'Winner'} (Ticket: ${winner.ticketNumber})`,
      description: "Enter your 4-digit Admin PIN to permanently remove this winner from the archive. Any ceremony photos on Cloudinary will also be cleaned up.",
      confirmText: "Verify PIN & Delete Winner",
      onConfirm: async () => {
        // 1. Delete all Cloudinary photos associated with this winner
        const photosToDelete = [
          ...(winner.photos || []),
          ...(winner.photoUrl ? [winner.photoUrl] : [])
        ];

        const uniqueCloudinaryPhotos = Array.from(new Set(photosToDelete)).filter(url => url && url.includes('cloudinary.com'));
        
        if (uniqueCloudinaryPhotos.length > 0) {
          console.log(`Deleting ${uniqueCloudinaryPhotos.length} Cloudinary images for winner ${winner.customerName}...`);
          await Promise.allSettled(uniqueCloudinaryPhotos.map(url => deleteCloudinaryImage(url)));
        }

        // 2. Delete document from Firestore
        await deleteDoc(doc(db, 'giveaway_winners', winner.id!));
        
        // 3. Instant local state update
        setPastWinners(prev => prev.filter(w => w.id !== winner.id));
        showToast(`Removed ${winner.customerName || 'winner'} & deleted photos from Cloudinary`);
        
        fetchData(false).catch(() => {});
      }
    });
  };

  // Open Add / Restore Winner Modal
  const handleOpenAddWinnerModal = (presetEntry?: GiveawayEntry) => {
    if (presetEntry) {
      setWinnerSourceMode('from_entry');
      setSelectedEntryId(presetEntry.id);
      setWinnerTicketNumber(presetEntry.ticketNumber || '');
      setWinnerCustomerName(presetEntry.customerName || '');
      setWinnerCustomerPhone(presetEntry.customerPhone || '');
      setWinnerPlace(presetEntry.place || 'Hubli');
      setWinnerBillNumber(presetEntry.billNumber || '');
      setWinnerItemPurchased(presetEntry.itemPurchased || 'Used Laptop');
      setWinnerCampaignName(presetEntry.campaignName || config.campaignName || 'Tech Beast In-Store Mega Lucky Draw');
      setWinnerRoundNumber(presetEntry.roundNumber || config.roundNumber || 1);
    } else {
      setWinnerSourceMode(entries.length > 0 ? 'from_entry' : 'manual');
      setSelectedEntryId('');
      setWinnerTicketNumber('');
      setWinnerCustomerName('');
      setWinnerCustomerPhone('');
      setWinnerPlace('Hubli');
      setWinnerBillNumber('');
      setWinnerItemPurchased('Used Laptop');
      setWinnerCampaignName(config.campaignName || 'Tech Beast In-Store Mega Lucky Draw');
      setWinnerRoundNumber(config.roundNumber || 1);
    }
    setWinnerPrizeWon(config.prizes?.[0]?.title || 'RGB Mechanical Gaming Keyboard & Mouse Kit');
    setWinnerRank(1);
    setWinnerDrawnAt(new Date().toISOString().slice(0, 16));
    setShowAddWinnerModal(true);
  };

  // Select customer from registered entries to autofill
  const handleSelectEntryForWinner = (entryId: string) => {
    setSelectedEntryId(entryId);
    const found = entries.find(e => e.id === entryId);
    if (found) {
      setWinnerTicketNumber(found.ticketNumber || '');
      setWinnerCustomerName(found.customerName || '');
      setWinnerCustomerPhone(found.customerPhone || '');
      setWinnerPlace(found.place || 'Hubli');
      setWinnerBillNumber(found.billNumber || '');
      setWinnerItemPurchased(found.itemPurchased || 'Used Laptop');
      if (found.campaignName) setWinnerCampaignName(found.campaignName);
      if (found.roundNumber) setWinnerRoundNumber(found.roundNumber);
    }
  };

  // Save / Restore Winner to Firestore & Local State
  const handleSaveWinnerToArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingWinner) return;

    if (!winnerCustomerName.trim() || !winnerTicketNumber.trim() || !winnerPrizeWon.trim()) {
      showToast("Please enter Customer Name, Ticket Number, and Prize Won");
      return;
    }

    setIsSavingWinner(true);
    try {
      const cleanPhone = winnerCustomerPhone.replace(/\D/g, '');
      const newWinnerDoc: Omit<WinnerRecord, 'id'> = {
        ticketNumber: winnerTicketNumber.trim().toUpperCase(),
        customerName: winnerCustomerName.trim(),
        customerPhone: cleanPhone || winnerCustomerPhone.trim(),
        place: winnerPlace.trim() || 'Hubli',
        billNumber: winnerBillNumber.trim().toUpperCase(),
        itemPurchased: winnerItemPurchased.trim(),
        prizeWon: winnerPrizeWon.trim(),
        rank: Number(winnerRank) || 1,
        roundNumber: Number(winnerRoundNumber) || config.roundNumber || 1,
        campaignName: winnerCampaignName.trim() || config.campaignName || 'Tech Beast In-Store Mega Lucky Draw',
        drawnAt: winnerDrawnAt ? new Date(winnerDrawnAt).toISOString() : new Date().toISOString()
      };

      const docRef = await addDoc(collection(db, 'giveaway_winners'), newWinnerDoc);
      const createdWinner: WinnerRecord = { id: docRef.id, ...newWinnerDoc };

      // Update matching entry in giveaway_entries if exists
      const matchingEntry = entries.find(
        e => (selectedEntryId && e.id === selectedEntryId) || 
             e.ticketNumber.toUpperCase() === winnerTicketNumber.trim().toUpperCase()
      );
      if (matchingEntry) {
        await updateDoc(doc(db, 'giveaway_entries', matchingEntry.id), {
          isWinner: true,
          prizeWon: winnerPrizeWon.trim()
        });
        setEntries(prev => prev.map(e => e.id === matchingEntry.id ? { ...e, isWinner: true, prizeWon: winnerPrizeWon.trim() } : e));
      }

      setPastWinners(prev => [createdWinner, ...prev]);
      setShowAddWinnerModal(false);
      showToast(`🏆 ${winnerCustomerName} successfully saved to Winners Archive!`);
      fetchData(false).catch(() => {});
    } catch (err) {
      console.error("Error adding winner:", err);
      showToast("Failed to save winner to archive");
    } finally {
      setIsSavingWinner(false);
    }
  };

  // Open Edit Winner Modal
  const handleOpenEditWinnerModal = (winner: WinnerRecord) => {
    setEditingWinnerRecord({ ...winner });
  };

  // Save Edited Winner
  const handleSaveEditedWinner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWinnerRecord || !editingWinnerRecord.id || isSavingEditWinner) return;

    setIsSavingEditWinner(true);
    try {
      const { id, ...dataToSave } = editingWinnerRecord;
      await updateDoc(doc(db, 'giveaway_winners', id), {
        customerName: dataToSave.customerName.trim(),
        customerPhone: dataToSave.customerPhone.trim(),
        ticketNumber: dataToSave.ticketNumber.trim().toUpperCase(),
        place: dataToSave.place?.trim() || 'Hubli',
        billNumber: dataToSave.billNumber?.trim() || '',
        itemPurchased: dataToSave.itemPurchased?.trim() || '',
        prizeWon: dataToSave.prizeWon.trim(),
        rank: Number(dataToSave.rank) || 1,
        campaignName: dataToSave.campaignName || config.campaignName,
        roundNumber: Number(dataToSave.roundNumber) || 1
      });

      setPastWinners(prev => prev.map(w => w.id === id ? { ...w, ...dataToSave } : w));
      setEditingWinnerRecord(null);
      showToast(`Winner details updated for ${dataToSave.customerName}!`);
    } catch (err) {
      console.error("Error updating winner:", err);
      showToast("Failed to update winner details");
    } finally {
      setIsSavingEditWinner(false);
    }
  };

  // Copy full winners list announcement to clipboard
  const handleCopyFullWinnersAnnouncement = (winnersList: WinnerRecord[]) => {
    if (!winnersList || winnersList.length === 0) {
      showToast("No winners to copy");
      return;
    }
    const contestTitle = config.campaignName || 'Tech Beast Mega Lucky Draw';
    const lines = [
      `🏆 *TECH BEAST MEGA LUCKY DRAW — OFFICIAL WINNERS LIST* 🏆`,
      `🎉 *${contestTitle.toUpperCase()}*`,
      ``,
      `Congratulations to all our lucky winners! Here is the official list:`,
      ``,
      ...winnersList.map((w) => {
        const rankEmoji = w.rank === 1 ? '🥇 1st Prize' : w.rank === 2 ? '🥈 2nd Prize' : w.rank === 3 ? '🥉 3rd Prize' : `🎁 ${w.rank}th Prize`;
        return `${rankEmoji}: *${w.prizeWon}*\n👤 Winner: *${w.customerName}* (Ticket: ${w.ticketNumber})\n📍 Place: ${w.place || 'Hubli'}\n`;
      }),
      `📍 *Prize Collection:*`,
      `Winners are requested to visit the *Tech Beast Store, Hubli* with their original store bill to claim their prizes.`,
      ``,
      `📞 *Store Helpline / WhatsApp:* +91 95352 25266`,
      `🌐 *Tech Beast Hubli* — Laptops, Desktops, Custom PCs & Gaming`
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    showToast("📋 Full Winners Announcement copied to clipboard!");
  };

  // Open Photo Manager Modal for Winner
  const handleOpenPhotoManager = (winner: WinnerRecord) => {
    setEditingWinnerPhoto(winner);
    const existingPhotos = winner.photos?.length ? winner.photos : (winner.photoUrl ? [winner.photoUrl] : []);
    setWinnerPhotoList(existingPhotos);
  };

  // Save Winner Photos to Firestore & Local State
  const handleSaveWinnerPhotos = async () => {
    if (!editingWinnerPhoto || !editingWinnerPhoto.id) return;
    setIsSavingWinnerPhotos(true);

    try {
      // Find any images that were originally attached to this winner but removed in this session
      const originalPhotos = [
        ...(editingWinnerPhoto.photos || []),
        ...(editingWinnerPhoto.photoUrl ? [editingWinnerPhoto.photoUrl] : [])
      ];
      const removedCloudinaryPhotos = originalPhotos.filter(
        url => url && !winnerPhotoList.includes(url) && url.includes('cloudinary.com')
      );

      if (removedCloudinaryPhotos.length > 0) {
        console.log(`Deleting ${removedCloudinaryPhotos.length} removed Cloudinary photos...`);
        await Promise.allSettled(removedCloudinaryPhotos.map(url => deleteCloudinaryImage(url)));
      }

      const primaryPhoto = winnerPhotoList.length > 0 ? winnerPhotoList[0] : null;
      await updateDoc(doc(db, 'giveaway_winners', editingWinnerPhoto.id), {
        photos: winnerPhotoList,
        photoUrl: primaryPhoto
      });

      // Update local state immediately
      setPastWinners(prev => prev.map(w => {
        if (w.id === editingWinnerPhoto.id) {
          return {
            ...w,
            photos: winnerPhotoList,
            photoUrl: primaryPhoto || undefined
          };
        }
        return w;
      }));

      showToast(`📸 Photos saved for ${editingWinnerPhoto.customerName}!`);
      setEditingWinnerPhoto(null);
      setWinnerPhotoList([]);
    } catch (err) {
      console.error("Error saving winner photos:", err);
      showToast("Failed to save winner photos");
    } finally {
      setIsSavingWinnerPhotos(false);
    }
  };

  // Fullscreen Stage Toggle
  const toggleFullscreenStage = () => {
    if (!isBigScreenMode) {
      setIsBigScreenMode(true);
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
      } catch (e) {}
    } else {
      setIsBigScreenMode(false);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch (e) {}
    }
  };

  // Launch New Contest Event
  const handleCreateNewContest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingContest) return;
    if (!newContestName.trim()) {
      showToast("Please enter a contest name");
      return;
    }

    setIsCreatingContest(true);
    try {
      const nextRound = (config.roundNumber || 1) + 1;
      const campaignSlug = newContestName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30);
      const activeCampaignId = `${campaignSlug}_${Date.now()}`;

      const updatedConfig: GiveawayConfig = {
        ...config,
        campaignName: newContestName.trim(),
        activeCampaignId,
        roundNumber: nextRound,
        drawDate: newContestDrawDate.trim() || 'End of Month',
        drawTime: newContestDrawTime.trim() || '7:00 PM',
        status: 'active'
      };

      await setDoc(doc(db, 'giveaway_config', 'activeCampaign'), updatedConfig);
      setConfig(updatedConfig);
      setSelectedPrizeRank(1);
      setCurrentWinner(null);
      setWinningEntry(null);
      setShowNewContestModal(false);
      setNewContestName('');
      showToast(`🎉 Contest "${updatedConfig.campaignName}" is now LIVE!`);
      fetchData(false).catch(() => {});
    } catch (err) {
      console.error(err);
      showToast("Failed to launch new contest event");
    } finally {
      setIsCreatingContest(false);
    }
  };

  // Advance to Next Round / Reset
  const handleStartNextRound = () => {
    setNewContestName(`Tech Beast Mega Lucky Draw (Month ${ (config.roundNumber || 1) + 1 })`);
    setNewContestDrawDate(config.drawDate || 'End of Month');
    setNewContestDrawTime(config.drawTime || '7:00 PM');
    setShowNewContestModal(true);
  };

  // Save Settings
  const handleSaveConfig = async () => {
    if (isSavingConfig) return;
    setIsSavingConfig(true);
    try {
      await setDoc(doc(db, 'giveaway_config', 'activeCampaign'), config);
      showToast("Giveaway settings saved successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to save settings");
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Add / Remove Prizes
  const handleAddPrize = () => {
    const nextRank = (config.prizes?.length || 0) + 1;
    const newPrize: GiveawayPrize = {
      id: Date.now().toString(),
      rank: nextRank,
      title: 'New Prize Item',
      subtitle: `${nextRank}th Prize`,
      icon: '🎁'
    };
    setConfig({
      ...config,
      prizes: [...(config.prizes || []), newPrize]
    });
  };

  const handleUpdatePrize = (idx: number, field: keyof GiveawayPrize, val: any) => {
    const updated = [...config.prizes];
    updated[idx] = { ...updated[idx], [field]: val };
    setConfig({ ...config, prizes: updated });
  };

  const handleRemovePrize = (idx: number) => {
    const updated = config.prizes.filter((_, i) => i !== idx);
    setConfig({ ...config, prizes: updated });
  };

  // Manual Add Entry
  const handleManualAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAddingEntry) return;

    if (!newCustName.trim() || !newCustPhone.trim() || !newBillNo.trim()) {
      showToast("Please fill all required fields");
      return;
    }
    const cleanPhone = newCustPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      showToast("Please enter a valid 10-digit mobile number");
      return;
    }

    setIsAddingEntry(true);

    try {
      const ticketNumber = await getNextLuckyDrawTicketNumber();

      const entryData = {
        ticketNumber,
        campaignId: config.activeCampaignId || 'round_1',
        campaignName: config.campaignName || 'Tech Beast In-Store Mega Lucky Draw',
        roundNumber: config.roundNumber || 1,
        customerName: newCustName.trim(),
        customerPhone: cleanPhone,
        place: newCustPlace.trim() || 'Hubli',
        billNumber: newBillNo.trim().toUpperCase(),
        itemPurchased: newItemPurchased,
        purchaseDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        isWinner: false,
        prizeWon: null,
        verified: true
      };

      const docRef = await addDoc(collection(db, 'giveaway_entries'), entryData);

      // Instant optimistic UI update
      const newSavedEntry: GiveawayEntry = {
        id: docRef.id,
        ...entryData
      };
      setEntries(prev => [newSavedEntry, ...prev]);

      // Update sequence display
      const match = ticketNumber.match(/(\d+)$/);
      if (match) {
        const seqNum = parseInt(match[1], 10);
        if (!isNaN(seqNum)) {
          const nextVal = seqNum + 1;
          setCurrentSeq(nextVal);
          setEditingSeq(String(nextVal).padStart(4, '0'));
        }
      }

      showToast(`✅ Ticket ${ticketNumber} added for ${newCustName}!`);
      setShowAddModal(false);
      setNewCustName('');
      setNewCustPhone('');
      setNewCustPlace('');
      setNewBillNo('');
      
      // Non-blocking background sync
      fetchData(false).catch(() => {});
    } catch (err) {
      console.error(err);
      showToast("Failed to add entry. Please check connection.");
    } finally {
      setIsAddingEntry(false);
    }
  };

  // Update Ticket Sequence
  const handleUpdateTicketSequence = async () => {
    if (isUpdatingSeq) return;
    const num = parseInt(editingSeq, 10);
    if (isNaN(num) || num < 1) {
      showToast("Please enter a valid positive number");
      return;
    }
    setIsUpdatingSeq(true);
    try {
      await updateTicketSequence(num);
      setCurrentSeq(num);
      const formatted = formatTicketNumber(num);
      showToast(`Next ticket serial number set to ${formatted}!`);
    } catch (err) {
      console.error(err);
      showToast("Failed to update ticket sequence");
    } finally {
      setIsUpdatingSeq(false);
    }
  };

  // Toggle Verification
  const handleToggleVerify = async (entry: GiveawayEntry) => {
    try {
      const newStatus = !entry.verified;
      await updateDoc(doc(db, 'giveaway_entries', entry.id), { verified: newStatus });
      setEntries(entries.map(e => e.id === entry.id ? { ...e, verified: newStatus } : e));
      showToast(newStatus ? "Entry verified" : "Verification removed");
    } catch (err) {
      console.error(err);
      showToast("Failed to update verification");
    }
  };

  // Delete Entry (Protected with 4-Digit Security PIN)
  const handleDeleteEntry = (entryId: string, ticketNo: string, customerName?: string) => {
    confirmWithPin({
      title: "Delete Lucky Draw Ticket",
      itemName: `${customerName || 'Customer Entry'} (Ticket: ${ticketNo})`,
      description: `Enter your 4-digit Admin PIN to permanently delete ticket ${ticketNo} from the contest ledger.`,
      confirmText: "Verify PIN & Delete Ticket",
      onConfirm: async () => {
        await deleteDoc(doc(db, 'giveaway_entries', entryId));
        setEntries(prev => prev.filter(e => e.id !== entryId));
        showToast(`Entry ${ticketNo} deleted`);
      }
    });
  };

  // Export CSV
  const handleExportCSV = () => {
    if (entries.length === 0) {
      showToast("No entries to export");
      return;
    }
    const headers = ["Ticket Number", "Contest Event", "Customer Name", "Phone", "City", "Bill Number", "Item Purchased", "Purchase Date", "Verified", "Winner", "Prize Won", "Date Entered"];
    const rows = entries.map(e => [
      e.ticketNumber,
      `"${e.campaignName || config.campaignName || `Round ${e.roundNumber || 1}`}"`,
      `"${e.customerName}"`,
      `"${e.customerPhone}"`,
      `"${e.place}"`,
      `"${e.billNumber}"`,
      `"${e.itemPurchased}"`,
      e.purchaseDate,
      e.verified ? "YES" : "NO",
      e.isWinner ? "YES" : "NO",
      `"${e.prizeWon || ''}"`,
      e.createdAt
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const safeName = (config.campaignName || 'LuckyDraw').replace(/[^a-zA-Z0-9]/g, '_');
    link.setAttribute("download", `TechBeast_LuckyDraw_Entries_${safeName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV file exported successfully!");
  };

  const handlePrintStandee = () => {
    window.print();
  };

  const filteredEntries = entries.filter(e => {
    const matchesSearch = 
      (e.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.customerPhone || '').includes(searchQuery) ||
      (e.ticketNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.billNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.place || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.campaignName || '').toLowerCase().includes(searchQuery.toLowerCase());

    const isCurrent = matchesCurrentContest(e);
    const eventName = e.campaignName || (e.roundNumber ? `Round #${e.roundNumber}` : 'General Contest');

    const matchesFilter = 
      filterContest === 'all' ? true :
      filterContest === 'current' ? isCurrent :
      eventName === filterContest;

    return matchesSearch && matchesFilter;
  });

  const standeeQrUrl = `${window.location.origin}/lucky-draw`;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-amber-500/40 text-amber-300 font-bold px-5 py-3 rounded-2xl  flex items-center gap-2 animate-fade-in">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 📺 FULL PAGE / FULL STAGE VIEW (CLEAN CORPORATE BROADCAST VIEW) */}
      {/* ========================================================================= */}
      {isBigScreenMode && (
        <div className="fixed inset-0 z-[99999] bg-[#0f0f10] text-[#ededed] flex flex-col justify-between p-6 sm:p-10 select-none overflow-hidden">

          {/* Top Stage Header */}
          <div className="flex items-center justify-between border-b border-[#ededed]/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#19191b] border border-[#ededed]/12 rounded-lg flex items-center justify-center font-semibold text-[#f59e0b] text-base">
                TB
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-semibold text-[#ededed] tracking-tight">
                  Tech Beast Hubli · {config.campaignName || 'Official Lucky Draw'}
                </h1>
                <div className="flex items-center gap-2 text-xs text-[#85858b] font-medium flex-wrap">
                  <span className="text-[#f59e0b] font-medium">{config.campaignName || 'Active Contest'}</span>
                  <span>·</span>
                  {previewEntryCount !== null ? (
                    <span className="px-2 py-0.5 rounded-md bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/30 font-medium flex items-center gap-1.5 tabular-nums">
                      <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Preview: {previewEntryCount} Names</span>
                    </span>
                  ) : (
                    <span className="tabular-nums">{eligiblePool.length} Eligible Participants</span>
                  )}
                  <span>·</span>
                  <span className="tabular-nums">Draw Date: {config.drawDate}</span>
                </div>
              </div>
            </div>

            {/* Active Drawing Prize Tag */}
            <div className="hidden md:flex items-center gap-3 bg-[#19191b] border border-[#ededed]/12 px-4 py-2.5 rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-[#f59e0b]/15 border border-[#f59e0b]/30 flex items-center justify-center text-[#f59e0b] shrink-0">
                <Trophy className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="text-left">
                <span className="text-[11px] font-medium text-[#f59e0b] block">
                  Drawing for {selectedPrize.subtitle}
                </span>
                <span className="text-sm font-semibold text-[#ededed] block">
                  {selectedPrize.title}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              {previewEntryCount !== null && (
                <button
                  onClick={() => {
                    setPreviewEntryCount(null);
                    setCurrentWinner(null);
                    setWinningEntry(null);
                  }}
                  className="px-3 py-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                  title="Return to real store entries"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                  <span>Exit Preview</span>
                </button>
              )}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-2.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#19191b] text-[#f59e0b] border-[#ededed]/12'
                    : 'bg-[#141415] text-[#85858b] border-[#ededed]/10'
                }`}
                title="Toggle tick sound effects"
              >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
              <button
                onClick={toggleFullscreenStage}
                className="px-3.5 py-2 bg-[#19191b] hover:bg-[#232325] text-[#ededed] border border-[#ededed]/12 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" strokeWidth={1.75} />
                <span>Exit Stage</span>
              </button>
            </div>
          </div>

          {/* Center Stage: Wheel & Spin Button */}
          <div className="flex-1 flex flex-col items-center justify-center my-auto space-y-6">

            {/* Small Screen Target indicator */}
            <div className="md:hidden text-center space-y-1">
              <span className="text-xs font-medium text-[#f59e0b]">
                {selectedPrize.subtitle}: {selectedPrize.title}
              </span>
            </div>

            {/* Canvas Wheel */}
            <div className="relative p-3 rounded-full bg-[#19191b] border border-[#ededed]/12">
              <canvas
                ref={bigScreenCanvasRef}
                width={520}
                height={520}
                className="max-w-full w-[320px] sm:w-[460px] md:w-[500px] h-[320px] sm:h-[460px] md:h-[500px] mx-auto"
              />
            </div>

            {/* Spin Button */}
            <div>
              <button
                onClick={startRealisticSpin}
                disabled={isSpinning || (previewEntryCount === null && eligiblePool.length === 0)}
                className="px-10 sm:px-14 py-3.5 sm:py-4 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-sm sm:text-base rounded-xl active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
              >
                {isSpinning
                  ? 'Spinning Wheel...'
                  : previewEntryCount !== null
                  ? `Test Spin for ${selectedPrize.subtitle} (${previewEntryCount} Names)`
                  : `Spin for ${selectedPrize.subtitle}`}
              </button>
            </div>
          </div>

          {/* Bottom Bar: Sequential Prize List */}
          <div className="border-t border-[#ededed]/10 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#85858b]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-[#85858b]">Prize Schedule:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {config.prizes?.map((p) => (
                  <span
                    key={p.id}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      p.rank === selectedPrizeRank
                        ? 'bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/30'
                        : currentRoundWinners.some(w => w.rank === p.rank)
                        ? 'bg-[#141415] text-[#85858b] border border-[#ededed]/8 line-through opacity-50'
                        : 'bg-[#19191b] text-[#a1a1a6] border border-[#ededed]/10'
                    }`}
                  >
                    {p.subtitle}
                  </span>
                ))}
              </div>
            </div>
            <div className="font-mono text-[#85858b] text-[11px]">
              Press ESC or Exit Stage to return
            </div>
          </div>

          {/* PROMINENT CENTER STAGE WINNER ANNOUNCEMENT MODAL */}
          {currentWinner && (
            <div className="fixed inset-0 z-[100000] bg-[#0b0b0c]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none">
              {/* WINNER CARD CONTAINER */}
              <div className="relative z-10 bg-[#141415] border border-[#ededed]/15 rounded-2xl p-6 sm:p-10 max-w-2xl w-full text-center animate-winner-enter space-y-6 overflow-hidden shadow-2xl">
                {/* Top Brass Accent Line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#f59e0b]" />

                {/* Prize Rank Badge */}
                <div className="flex items-center justify-center pt-1">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#f59e0b]/12 border border-[#f59e0b]/30 text-[#f59e0b] text-[13px] font-medium">
                    <Trophy className="w-4 h-4" strokeWidth={1.5} />
                    <span>
                      {currentWinner.rank === 1
                        ? '1st Prize Winner'
                        : currentWinner.rank === 2
                        ? '2nd Prize Winner'
                        : currentWinner.rank === 3
                        ? '3rd Prize Winner'
                        : 'Prize Winner'}
                    </span>
                  </div>
                </div>

                {/* Prize Won Title */}
                <h3 className="text-[18px] sm:text-[22px] font-medium text-[#ededed] tracking-tight">
                  {currentWinner.prizeWon}
                </h3>

                {/* HERO WINNER NAME SPOTLIGHT */}
                <div className="bg-[#0f0f10] rounded-xl p-6 sm:p-8 border border-[#ededed]/10 space-y-3">
                  <div className="text-[12px] font-medium text-[#85858b]">
                    Selected winner
                  </div>

                  <h2 className="text-[32px] sm:text-[48px] md:text-[54px] font-semibold tracking-tight text-white leading-tight">
                    {currentWinner.customerName}
                  </h2>

                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#19191b] border border-[#ededed]/12 text-[#f59e0b] font-mono font-medium text-[14px] tabular-nums">
                    <QrCode className="w-4 h-4" strokeWidth={1.5} />
                    <span>Ticket #{currentWinner.ticketNumber}</span>
                  </div>
                </div>

                {/* Customer Store Purchase Details */}
                <div className="flex flex-wrap items-center justify-center gap-2 text-[13px] text-[#a1a1a6]">
                  <span className="bg-[#19191b] px-3 py-1.5 rounded-lg border border-[#ededed]/8">
                    {currentWinner.place || 'Hubli'}
                  </span>
                  <span className="bg-[#19191b] px-3 py-1.5 rounded-lg border border-[#ededed]/8 font-mono tabular-nums">
                    Bill: {currentWinner.billNumber || 'Store Invoice'}
                  </span>
                  {currentWinner.itemPurchased && (
                    <span className="bg-[#19191b] px-3 py-1.5 rounded-lg border border-[#ededed]/8">
                      {currentWinner.itemPurchased}
                    </span>
                  )}
                </div>

                {/* Phone & Masking */}
                <div className="text-[13px] text-[#85858b] flex items-center justify-center gap-2">
                  <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="font-mono text-[#ededed] tabular-nums">
                    {revealFullPhone
                      ? currentWinner.customerPhone
                      : `${currentWinner.customerPhone.slice(0, 3)}••••${currentWinner.customerPhone.slice(-3)}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevealFullPhone(!revealFullPhone)}
                    className="text-[12px] text-[#f59e0b] hover:underline cursor-pointer ml-1"
                  >
                    {revealFullPhone ? 'Mask' : 'Reveal'}
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={triggerWinnerCelebration}
                    className="w-full sm:w-auto px-4 h-11 bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/12 text-[#ededed] font-medium rounded-lg text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <PartyPopper className="w-4 h-4 text-[#f59e0b]" strokeWidth={1.5} />
                    <span>Replay confetti</span>
                  </button>

                  {previewEntryCount !== null ? (
                    <>
                      <button
                        onClick={() => {
                          setCurrentWinner(null);
                          setWinningEntry(null);
                          setTimeout(() => startRealisticSpin(), 150);
                        }}
                        className="w-full sm:w-auto px-5 h-11 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium rounded-lg text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <RotateCw className="w-4 h-4" strokeWidth={1.5} />
                        <span>Spin again</span>
                      </button>
                      <button
                        onClick={() => {
                          setPreviewEntryCount(null);
                          setCurrentWinner(null);
                          setWinningEntry(null);
                        }}
                        className="w-full sm:w-auto px-5 h-11 bg-[#19191b] hover:bg-[#232325] border border-[#ededed]/12 text-[#ededed] font-medium rounded-lg text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={1.5} />
                        <span>Exit preview</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={handleSendWinnerWhatsApp}
                        className="w-full sm:w-auto px-5 h-11 bg-[#16a34a] hover:bg-[#15803d] text-white font-medium rounded-lg text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" strokeWidth={1.5} />
                        <span>Send WhatsApp alert</span>
                      </button>
                      <button
                        onClick={handleConfirmWinnerAndNext}
                        className="w-full sm:w-auto px-5 h-11 bg-[#f59e0b] hover:bg-[#d97706] text-[#0f0f10] font-semibold rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" strokeWidth={1.75} />
                        <span>Confirm & next prize</span>
                        <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#ededed]/10 pb-5 print:hidden">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#19191b] border border-[#ededed]/10 flex items-center justify-center text-[#f59e0b] shrink-0">
            <Gift className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-semibold text-[#ededed] tracking-tight">
                Lucky Draw & Giveaways
              </h1>
              <span className="text-xs bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/25 px-2.5 py-0.5 rounded-md font-medium truncate max-w-[240px]">
                {config.campaignName || 'Active Contest'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#85858b] mt-0.5">
              Manage customer entries, run the live prize wheel, and record verified winners.
            </p>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={toggleFullscreenStage}
            className="px-3.5 py-2 bg-[#19191b] hover:bg-[#232325] text-[#ededed] border border-[#ededed]/12 font-medium rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer"
            title="Open full page stage view for big screen / video recording"
          >
            <Tv className="w-4 h-4 text-[#f59e0b]" strokeWidth={1.75} />
            <span>Full Stage View</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            <span>Add Walk-in Entry</span>
          </button>
          <button
            onClick={() => fetchData()}
            className="px-3 py-2 bg-[#141415] hover:bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed] border border-[#ededed]/10 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Refresh</span>
          </button>
          <a
            href="/lucky-draw"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 bg-[#141415] hover:bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed] border border-[#ededed]/10 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Store Form</span>
          </a>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 bg-[#141415] p-1 rounded-xl border border-[#ededed]/10 overflow-x-auto print:hidden">
        <button
          onClick={() => setActiveTab('wheel')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'wheel'
              ? 'bg-[#232325] text-[#ededed] border border-[#ededed]/12'
              : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
          }`}
        >
          <Sparkles className={`w-4 h-4 ${activeTab === 'wheel' ? 'text-[#f59e0b]' : 'text-[#85858b]'}`} strokeWidth={1.75} />
          <span>Spin The Wheel</span>
        </button>
        <button
          onClick={() => setActiveTab('entries')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'entries'
              ? 'bg-[#232325] text-[#ededed] border border-[#ededed]/12'
              : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
          }`}
        >
          <FileText className="w-4 h-4" strokeWidth={1.75} />
          <span>Customer Entries</span>
          <span className="px-1.5 py-0.5 rounded bg-[#0f0f10] border border-[#ededed]/10 text-[11px] font-mono tabular-nums text-[#a1a1a6]">
            {entries.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('standee')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'standee'
              ? 'bg-[#232325] text-[#ededed] border border-[#ededed]/12'
              : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
          }`}
        >
          <QrCode className="w-4 h-4" strokeWidth={1.75} />
          <span>Counter QR Standee</span>
        </button>
        <button
          onClick={() => setActiveTab('winners')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'winners'
              ? 'bg-[#232325] text-[#ededed] border border-[#ededed]/12'
              : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
          }`}
        >
          <Trophy className={`w-4 h-4 ${activeTab === 'winners' ? 'text-[#f59e0b]' : 'text-[#85858b]'}`} strokeWidth={1.75} />
          <span>Winners Archive</span>
          <span className="px-1.5 py-0.5 rounded bg-[#0f0f10] border border-[#ededed]/10 text-[11px] font-mono tabular-nums text-[#a1a1a6]">
            {pastWinners.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('campaign')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'campaign'
              ? 'bg-[#232325] text-[#ededed] border border-[#ededed]/12'
              : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
          }`}
        >
          <Calendar className="w-4 h-4" strokeWidth={1.75} />
          <span>Campaign Setup</span>
        </button>
      </div>

      {/* ==================================================== */}
      {/* TAB 1: LIVE LUCKY WHEEL */}
      {/* ==================================================== */}
      {activeTab === 'wheel' && (
        <div className="space-y-6 print:hidden">

          {/* Wheel Preview & Density Controls */}
          <div className="bg-[#19191b] border border-[#ededed]/10 rounded-xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-2 rounded-lg bg-[#141415] border border-[#ededed]/10 text-[#a1a1a6] shrink-0">
                <Eye className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="text-left space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[#ededed] text-xs">
                    Wheel Preview Mode
                  </span>
                  {previewEntryCount !== null ? (
                    <span className="px-2 py-0.5 rounded-md bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/25 text-[11px] font-medium tabular-nums">
                      Simulating {previewEntryCount} Names
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-[11px] font-medium tabular-nums">
                      Live Pool ({eligiblePool.length} Active)
                    </span>
                  )}
                </div>
                <p className="text-[#85858b] text-xs leading-relaxed">
                  {previewEntryCount !== null
                    ? 'Previewing wheel density with sample names. Real customer tickets are untouched.'
                    : 'Test wheel slice readability with sample participant counts before going live.'}
                </p>
              </div>
            </div>

            {/* Quick Preset Buttons & Controls */}
            <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto justify-start lg:justify-end">
              <button
                type="button"
                onClick={() => {
                  setPreviewEntryCount(null);
                  setCurrentWinner(null);
                  setWinningEntry(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 cursor-pointer ${
                  previewEntryCount === null
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#141415] hover:bg-[#232325] text-[#a1a1a6] border border-[#ededed]/10'
                }`}
              >
                <CheckCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="tabular-nums">Live ({eligiblePool.length})</span>
              </button>

              {[20, 40, 60, 80].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    setPreviewEntryCount(count);
                    setCurrentWinner(null);
                    setWinningEntry(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium tabular-nums transition cursor-pointer ${
                    previewEntryCount === count
                      ? 'bg-[#dc2626] text-white'
                      : 'bg-[#141415] hover:bg-[#232325] text-[#a1a1a6] border border-[#ededed]/10'
                  }`}
                >
                  {count}
                </button>
              ))}

              {/* Custom Count */}
              <div className="flex items-center gap-1.5 bg-[#141415] border border-[#ededed]/10 rounded-lg px-2 py-1">
                <span className="text-[11px] font-medium text-[#85858b]">Custom</span>
                <input
                  type="number"
                  min="5"
                  max="100"
                  value={customPreviewInput}
                  onChange={(e) => setCustomPreviewInput(e.target.value)}
                  className="w-11 bg-[#0f0f10] text-[#ededed] text-xs font-mono tabular-nums rounded px-1.5 py-0.5 border border-[#ededed]/10 text-center focus:outline-none focus:border-[#ededed]/30"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseInt(customPreviewInput, 10);
                    if (!isNaN(parsed) && parsed >= 4 && parsed <= 120) {
                      setPreviewEntryCount(parsed);
                      setCurrentWinner(null);
                      setWinningEntry(null);
                    }
                  }}
                  className="px-2 py-0.5 bg-[#232325] hover:bg-[#2d2d30] text-[#ededed] rounded text-[11px] font-medium cursor-pointer transition"
                >
                  Set
                </button>
              </div>

              {previewEntryCount !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewEntryCount(null);
                    setCurrentWinner(null);
                    setWinningEntry(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  title="Remove fake preview names and return to real customer pool"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove Fake Names</span>
                </button>
              )}
            </div>
          </div>
          
          {/* SEQUENTIAL PRIZE STEPPER */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Prize Drawing Schedule:
              </span>
              <span className="text-slate-400 font-medium">
                {previewEntryCount !== null ? (
                  <span className="text-[#a1a1a6] font-bold">
                    👁️ {previewEntryCount} Simulated Preview Participants
                  </span>
                ) : (
                  <>
                    <strong className="text-white">{eligiblePool.length}</strong> Participants in Current Pool
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {config.prizes?.map((prize) => {
                const isCurrent = prize.rank === selectedPrizeRank;
                const existingWinner = currentRoundWinners.find(w => w.rank === prize.rank);

                return (
                  <button
                    key={prize.id}
                    onClick={() => {
                      if (!isSpinning) setSelectedPrizeRank(prize.rank);
                    }}
                    disabled={isSpinning}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-slate-800/90 border-amber-500/50 shadow-sm'
                        : existingWinner
                        ? 'bg-slate-950/60 border-slate-800 opacity-60'
                        : 'bg-slate-950/60 border-slate-800/60 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-base">{prize.icon || '🎁'}</span>
                      {existingWinner ? (
                        <span className="text-[9px] font-bold uppercase text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Check className="w-3 h-3" /> DRAWN
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[9px] font-bold uppercase text-amber-400 bg-amber-950/60 border border-amber-800/40 px-1.5 py-0.5 rounded">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-[9px] font-medium uppercase text-slate-500">
                          UPCOMING
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] font-bold uppercase text-amber-400 tracking-wider">
                      {prize.subtitle || `${prize.rank}th Prize`}
                    </div>
                    <div className="text-xs font-semibold text-white truncate">
                      {prize.title}
                    </div>

                    {existingWinner && (
                      <div className="text-[10px] text-emerald-400 font-medium mt-1 truncate">
                        ✓ {existingWinner.customerName}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ACTIVE PRIZE BANNER */}
          <div className="bg-[#19191b] border border-[#ededed]/8 p-5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-[#f59e0b]/12 text-[#f59e0b] text-[12px] font-medium">
                <Trophy className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Drawing for: {selectedPrize.subtitle}</span>
              </div>
              <h2 className="text-[20px] sm:text-[24px] font-medium text-[#ededed] tracking-tight">
                {selectedPrize.title}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`h-9 px-3 rounded-lg text-[13px] border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  soundEnabled
                    ? 'bg-[#232325] text-[#f59e0b] border-[#ededed]/12'
                    : 'bg-[#141415] text-[#85858b] border-[#ededed]/8'
                }`}
                title="Toggle wheel tick sound"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" strokeWidth={1.5} /> : <VolumeX className="w-4 h-4" strokeWidth={1.5} />}
                <span>{soundEnabled ? 'Sound on' : 'Muted'}</span>
              </button>
              <button
                onClick={toggleFullscreenStage}
                className="px-4 h-9 bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] font-medium rounded-lg text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer border border-[#ededed]/12"
              >
                <Maximize2 className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Full stage</span>
              </button>
            </div>
          </div>

          {/* MAIN STAGE: ROTATING CANVAS WHEEL */}
          <div className="bg-[#0f0f10] border border-[#ededed]/10 rounded-2xl p-6 sm:p-10 text-center relative overflow-hidden space-y-6">
            {/* Active Preview Banner */}
            {previewEntryCount !== null && (
              <div className="bg-[#19191b] border border-[#ededed]/12 text-[#ededed] px-4 py-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] max-w-xl mx-auto">
                <div className="flex items-center gap-2.5 text-left">
                  <Eye className="w-4 h-4 text-[#f59e0b] shrink-0" strokeWidth={1.5} />
                  <span>
                    Preview mode: showing <strong className="font-mono">{previewEntryCount}</strong> sample names. Live entries are untouched.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewEntryCount(null);
                    setCurrentWinner(null);
                    setWinningEntry(null);
                  }}
                  className="px-3 h-8 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium rounded-lg text-[12px] flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Exit preview</span>
                </button>
              </div>
            )}

            {/* Center Wheel with Machined Bezel */}
            <div className="relative inline-flex items-center justify-center mx-auto p-3 sm:p-4 rounded-full bg-[#19191b] border border-[#ededed]/12">
              <canvas
                ref={canvasRef}
                width={500}
                height={500}
                className="max-w-full w-[300px] sm:w-[440px] h-[300px] sm:h-[440px] mx-auto"
              />
            </div>

            {/* BIG SPIN BUTTON */}
            <div className="space-y-2">
              <button
                onClick={startRealisticSpin}
                disabled={isSpinning || (previewEntryCount === null && eligiblePool.length === 0)}
                className="px-10 sm:px-14 h-12 sm:h-14 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-[15px] sm:text-[16px] rounded-xl active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer"
              >
                {isSpinning
                  ? 'Spinning wheel...'
                  : previewEntryCount !== null
                  ? `Test spin for ${selectedPrize.subtitle} (${previewEntryCount} names)`
                  : `Spin for ${selectedPrize.subtitle}`}
              </button>
              <div className="text-[12px] font-mono text-[#85858b] tabular-nums">
                {previewEntryCount !== null ? `${previewEntryCount} sample entries` : `${eligiblePool.length} eligible entries`}
              </div>
            </div>

            {/* INLINE WINNER CARD */}
            {currentWinner && (
              <div className="relative max-w-xl mx-auto rounded-2xl p-6 sm:p-7 space-y-4 animate-winner-enter bg-[#19191b] border border-[#f59e0b]/40 text-center overflow-hidden">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#f59e0b]/12 text-[#f59e0b] text-[12px] font-medium">
                  <Trophy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>
                    {previewEntryCount !== null ? 'Test simulation winner' : 'Winner selected'} ·{' '}
                    {currentWinner.rank === 1 ? '1st Prize' : currentWinner.rank === 2 ? '2nd Prize' : currentWinner.rank === 3 ? '3rd Prize' : 'Prize'}
                  </span>
                </div>

                <div className="text-[16px] sm:text-[18px] font-medium text-[#ededed]">{currentWinner.prizeWon}</div>

                <div className="bg-[#141415] p-5 rounded-xl border border-[#ededed]/10 space-y-2">
                  <h3 className="text-[26px] sm:text-[36px] font-semibold text-white tracking-tight">
                    {currentWinner.customerName}
                  </h3>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#19191b] border border-[#ededed]/10 text-[#f59e0b] font-mono text-[13px] tabular-nums">
                    <QrCode className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Ticket #{currentWinner.ticketNumber}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[13px] bg-[#141415] p-3.5 rounded-xl border border-[#ededed]/8 text-left">
                  <div>
                    <span className="text-[12px] text-[#85858b] block">Phone</span>
                    <strong className="font-mono text-[#ededed] tabular-nums">
                      {revealFullPhone
                        ? currentWinner.customerPhone
                        : `${currentWinner.customerPhone.slice(0, 3)}••••${currentWinner.customerPhone.slice(-3)}`}
                    </strong>
                    <button
                      type="button"
                      onClick={() => setRevealFullPhone(!revealFullPhone)}
                      className="text-[12px] text-[#f59e0b] hover:underline block mt-0.5 cursor-pointer"
                    >
                      {revealFullPhone ? 'Mask' : 'Reveal'}
                    </button>
                  </div>
                  <div>
                    <span className="text-[12px] text-[#85858b] block">City & bill</span>
                    <strong className="text-[#ededed] block truncate">{currentWinner.place || 'Hubli'}</strong>
                    <span className="text-[12px] font-mono text-[#85858b] block truncate">
                      {currentWinner.billNumber || 'Store Invoice'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-[#ededed]/8">
                  <button
                    onClick={triggerWinnerCelebration}
                    className="w-full sm:w-auto px-3.5 h-10 bg-[#232325] hover:bg-[#2c2c2e] text-[#ededed] border border-[#ededed]/10 font-medium rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <PartyPopper className="w-4 h-4 text-[#f59e0b]" strokeWidth={1.5} />
                    <span>Confetti</span>
                  </button>

                  {previewEntryCount !== null ? (
                    <>
                      <button
                        onClick={() => {
                          setCurrentWinner(null);
                          setWinningEntry(null);
                          setTimeout(() => startRealisticSpin(), 150);
                        }}
                        className="w-full sm:flex-1 h-10 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCw className="w-4 h-4" strokeWidth={1.5} />
                        <span>Spin again</span>
                      </button>
                      <button
                        onClick={() => {
                          setPreviewEntryCount(null);
                          setCurrentWinner(null);
                          setWinningEntry(null);
                        }}
                        className="w-full sm:flex-1 h-10 bg-[#141415] hover:bg-[#232325] border border-[#ededed]/10 text-[#ededed] font-medium rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={1.5} />
                        <span>Exit preview</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={handleSendWinnerWhatsApp}
                        className="w-full sm:flex-1 h-10 bg-[#16a34a] hover:bg-[#15803d] text-white font-medium rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" strokeWidth={1.5} />
                        <span>WhatsApp alert</span>
                      </button>
                      <button
                        onClick={handleConfirmWinnerAndNext}
                        className="w-full sm:flex-1 h-10 bg-[#f59e0b] hover:bg-[#d97706] text-[#0f0f10] font-semibold rounded-lg text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" strokeWidth={1.75} />
                        <span>Save & next prize</span>
                        <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: CUSTOMER ENTRIES LEDGER */}
      {/* ==================================================== */}
      {activeTab === 'entries' && (() => {
        const verifiedCount = entries.filter(e => e.verified).length;
        const verifiedPct = entries.length > 0 ? Math.round((verifiedCount / entries.length) * 100) : 0;

        return (
        <div className="space-y-4 print:hidden">

          {/* Entries Counter & Verification Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#19191b] border border-[#ededed]/10 p-4 rounded-xl flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#85858b] truncate">
                  Active Wheel Pool
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#141415] border border-[#ededed]/10 text-[#a1a1a6] truncate max-w-[110px]">
                  {config.campaignName || 'Current'}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl font-semibold text-[#ededed] tabular-nums">
                  {eligiblePool.length}
                </strong>
                <span className="text-xs text-[#85858b]">eligible</span>
              </div>
            </div>

            <div className="bg-[#19191b] border border-[#ededed]/10 p-4 rounded-xl flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#85858b]">Total Entries</span>
                <Users className="w-4 h-4 text-[#85858b]" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl font-semibold text-[#ededed] tabular-nums">
                  {entries.length}
                </strong>
                <span className="text-xs text-[#85858b]">all rounds</span>
              </div>
            </div>

            <div className="bg-[#19191b] border border-[#ededed]/10 p-4 rounded-xl flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#85858b]">Verified Bills</span>
                <span className="text-xs font-mono tabular-nums text-emerald-400 font-medium">
                  {verifiedPct}%
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-baseline gap-1.5">
                  <strong className="text-2xl font-semibold text-emerald-400 tabular-nums">
                    {verifiedCount}
                  </strong>
                  <span className="text-xs text-[#85858b] tabular-nums">/ {entries.length}</span>
                </div>
                <div className="h-1.5 w-full bg-[#141415] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${verifiedPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#19191b] border border-[#ededed]/10 p-4 rounded-xl flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#85858b]">Winners Recorded</span>
                <Trophy className="w-4 h-4 text-[#f59e0b]" strokeWidth={1.75} />
              </div>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl font-semibold text-[#f59e0b] tabular-nums">
                  {pastWinners.length}
                </strong>
                <span className="text-xs text-[#85858b]">archived</span>
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-[#19191b] border border-[#ededed]/10 p-3.5 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, phone, ticket, bill no, or item..."
                  className="w-full h-10 bg-[#141415] border border-[#ededed]/10 rounded-lg pl-9 pr-8 text-xs text-[#ededed] placeholder-[#85858b] focus:border-[#ededed]/30 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#85858b] hover:text-[#ededed] cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <span className="text-xs text-[#85858b] tabular-nums whitespace-nowrap px-1">
                Showing <strong className="text-[#ededed] font-medium">{filteredEntries.length}</strong> of {entries.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterContest}
                onChange={(e) => setFilterContest(e.target.value)}
                className="h-10 bg-[#141415] border border-[#ededed]/10 rounded-lg px-3 text-xs font-medium text-[#ededed] focus:outline-none focus:border-[#ededed]/30 cursor-pointer max-w-full sm:max-w-[240px] truncate"
              >
                <option value="current">Current Contest ({config.campaignName})</option>
                <option value="all">All Contests Combined</option>
                {uniqueContestEvents.filter(ev => ev !== config.campaignName).map(ev => (
                  <option key={ev} value={ev}>{ev}</option>
                ))}
              </select>

              <button
                onClick={handleExportCSV}
                className="h-10 px-3.5 bg-[#232325] hover:bg-[#2d2d30] text-[#ededed] border border-[#ededed]/10 font-medium rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Download className="w-4 h-4" strokeWidth={1.75} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Mobile Entries Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredEntries.length === 0 ? (
              <div className="bg-[#19191b] border border-[#ededed]/10 rounded-xl p-8 text-center text-[#85858b] text-sm">
                No customer entries match your search.
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <div key={entry.id} className="bg-[#19191b] border border-[#ededed]/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-[#f59e0b] tabular-nums">
                          {entry.ticketNumber}
                        </span>
                        {entry.isWinner && (
                          <span className="bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/25 text-[11px] px-2 py-0.5 rounded font-medium">
                            Winner
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-[#ededed] mt-1 truncate">
                        {entry.customerName}
                      </h4>
                    </div>
                    <button
                      onClick={() => handleToggleVerify(entry)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 cursor-pointer shrink-0 ${
                        entry.verified
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                          : 'bg-[#141415] text-[#85858b] border border-[#ededed]/10 hover:text-[#ededed]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{entry.verified ? 'Verified' : 'Verify'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#141415] border border-[#ededed]/8 rounded-lg p-2.5">
                    <div>
                      <span className="text-[#85858b] block text-[11px]">WhatsApp</span>
                      <a
                        href={`https://wa.me/91${entry.customerPhone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-400 font-mono tabular-nums hover:underline"
                      >
                        {entry.customerPhone}
                      </a>
                    </div>
                    <div>
                      <span className="text-[#85858b] block text-[11px]">Bill / Invoice</span>
                      <span className="text-[#ededed] font-mono tabular-nums">{entry.billNumber || '—'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[#85858b] block text-[11px]">Item Purchased</span>
                      <span className="text-[#a1a1a6]">{entry.itemPurchased || '—'}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[#85858b] tabular-nums">
                      {entry.place ? `${entry.place} · ` : ''}{entry.purchaseDate || '—'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          handleOpenAddWinnerModal(entry);
                          setActiveTab('winners');
                        }}
                        className="px-2.5 py-1.5 bg-[#232325] hover:bg-[#2d2d30] text-[#f59e0b] border border-[#ededed]/10 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Winner</span>
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(entry.id, entry.ticketNumber, entry.customerName)}
                        className="p-1.5 text-[#85858b] hover:text-red-400 hover:bg-red-500/10 rounded-lg transition cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Entries Table */}
          <div className="hidden md:block bg-[#19191b] border border-[#ededed]/10 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#141415] text-[#85858b] font-medium border-b border-[#ededed]/10">
                  <tr>
                    <th className="py-3 px-4">Ticket No</th>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">WhatsApp Mobile</th>
                    <th className="py-3 px-4">City / Place</th>
                    <th className="py-3 px-4">Bill / Invoice</th>
                    <th className="py-3 px-4">Item Purchased</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-center">Bill Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ededed]/8 text-[#a1a1a6]">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-10 text-center text-[#85858b] text-sm">
                        No customer entries match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#232325]/60 transition">
                        <td className="py-3 px-4 font-mono font-semibold text-[#f59e0b] tabular-nums whitespace-nowrap">
                          {entry.ticketNumber}
                          {entry.isWinner && (
                            <span className="ml-2 inline-block bg-[#f59e0b]/15 text-[#f59e0b] border border-[#f59e0b]/25 text-[11px] px-1.5 py-0.5 rounded font-medium font-sans">
                              Winner
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#ededed]">
                          {entry.customerName}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          <a
                            href={`https://wa.me/91${entry.customerPhone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-400 hover:underline inline-flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>{entry.customerPhone}</span>
                          </a>
                        </td>
                        <td className="py-3 px-4">{entry.place || '—'}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#ededed]">{entry.billNumber || '—'}</td>
                        <td className="py-3 px-4 truncate max-w-[200px]" title={entry.itemPurchased || ''}>
                          {entry.itemPurchased || '—'}
                        </td>
                        <td className="py-3 px-4 text-[#85858b] tabular-nums whitespace-nowrap">
                          {entry.purchaseDate || '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleToggleVerify(entry)}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition inline-flex items-center gap-1 cursor-pointer ${
                              entry.verified
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                                : 'bg-[#141415] text-[#85858b] border border-[#ededed]/10 hover:text-[#ededed]'
                            }`}
                            title="Click to toggle bill verification"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>{entry.verified ? 'Verified' : 'Verify'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                handleOpenAddWinnerModal(entry);
                                setActiveTab('winners');
                              }}
                              className="px-2.5 py-1 bg-[#141415] hover:bg-[#232325] text-[#f59e0b] border border-[#ededed]/10 rounded-md text-xs font-medium transition inline-flex items-center gap-1 cursor-pointer"
                              title="Record or restore as winner in archive"
                            >
                              <Trophy className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>Winner</span>
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(entry.id, entry.ticketNumber, entry.customerName)}
                              className="p-1.5 text-[#85858b] hover:text-red-400 hover:bg-red-500/10 rounded-md transition cursor-pointer"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
        );
      })()}

      {/* ==================================================== */}
      {/* TAB 3: 🖨️ PRINTABLE BILLING COUNTER QR STANDEE */}
      {/* ==================================================== */}
      {activeTab === 'standee' && (
        <div className="space-y-6">
          
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-xl print:hidden">
            <div>
              <h3 className="text-sm font-bold text-white uppercase">In-Store Counter QR Standee</h3>
              <p className="text-xs text-slate-400">
                Print and place this standee on your store billing counter.
              </p>
            </div>
            <button
              onClick={handlePrintStandee}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print Standee Card
            </button>
          </div>

          {/* PRINTABLE A4 / DESKTOP STANDEE CARD */}
          <div className="flex justify-center">
            <div 
              ref={standeePrintRef}
              className="bg-white text-slate-900 p-8 rounded-2xl border-4 border-red-600  max-w-lg w-full text-center space-y-6 relative overflow-hidden"
            >
              {/* Header */}
              <div className="border-b-2 border-red-600 pb-4">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-10 h-10 bg-red-600 text-white rounded-xl flex items-center justify-center font-semibold text-lg font-heading">
                    TB
                  </div>
                  <h2 className="text-2xl font-semibold font-heading tracking-tight text-slate-900 uppercase">
                    TECH BEAST HUBLI
                  </h2>
                </div>
                <p className="text-[10px] font-semibold tracking-widest text-red-600 uppercase">
                  LAPTOPS • DESKTOPS • CUSTOM PCS • ACCESSORIES
                </p>
              </div>

              {/* Headline */}
              <div className="space-y-1">
                <span className="bg-red-600 text-white font-semibold text-[11px] uppercase px-3 py-1 rounded-full">
                  🎁 BUY & WIN CONTEST
                </span>
                <h3 className="text-3xl font-semibold font-heading text-slate-900 leading-tight uppercase mt-2">
                  SCAN TO ENTER MONTHLY LUCKY DRAW!
                </h3>
                <p className="text-xs text-slate-600 font-bold">
                  Purchase any Laptop, Desktop, or PC & Win Exciting Gaming Gifts!
                </p>
              </div>

              {/* QR Code */}
              <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl inline-block shadow-inner">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(standeeQrUrl)}&margin=8`}
                  alt="Giveaway QR Standee"
                  className="w-[200px] h-[200px] object-contain rounded-xl mx-auto"
                  crossOrigin="anonymous"
                />
              </div>

              {/* Steps */}
              <div className="grid grid-cols-3 gap-2 text-left bg-red-50/70 border border-red-200 p-3.5 rounded-2xl text-[11px]">
                <div>
                  <span className="font-semibold text-red-600 block text-xs">STEP 1</span>
                  <span className="font-bold text-slate-800">Scan this QR with phone camera</span>
                </div>
                <div>
                  <span className="font-semibold text-red-600 block text-xs">STEP 2</span>
                  <span className="font-bold text-slate-800">Ask staff to unlock & enter details</span>
                </div>
                <div>
                  <span className="font-semibold text-red-600 block text-xs">STEP 3</span>
                  <span className="font-bold text-slate-800">Win prizes on live draw date!</span>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-slate-200 pt-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Visit Us: Tech Beast Hubli • Call/WhatsApp: +91 95352 25266
              </div>

            </div>
          </div>

        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 4: WINNERS ARCHIVE */}
      {/* ==================================================== */}
      {/* ==================================================== */}
      {/* TAB 4: WINNERS ARCHIVE & WHATSAPP DISPATCHER */}
      {/* ==================================================== */}
      {activeTab === 'winners' && (() => {
        const distinctWinnerCampaigns = Array.from(
          new Set(pastWinners.map(w => w.campaignName || `Round #${w.roundNumber || 1}`).filter(Boolean))
        );

        const filteredWinners = pastWinners.filter(w => {
          if (winnersRoundFilter === 'all') return true;
          const cName = w.campaignName || `Round #${w.roundNumber || 1}`;
          return cName === winnersRoundFilter;
        });

        return (
          <div className="space-y-4 print:hidden">
            {/* Header Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#19191b] border border-[#ededed]/10 p-4 sm:p-5 rounded-xl">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Trophy className="w-5 h-5 text-[#f59e0b]" strokeWidth={1.75} />
                  <h3 className="text-base font-semibold text-[#ededed]">
                    Winners Archive
                  </h3>
                  <span className="text-xs bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/25 px-2.5 py-0.5 rounded-md font-medium tabular-nums">
                    {pastWinners.length} Winners
                  </span>
                </div>
                <p className="text-xs text-[#85858b]">
                  Recorded winners from live spins. Upload ceremony photos and notify winners via WhatsApp.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {distinctWinnerCampaigns.length > 1 && (
                  <select
                    value={winnersRoundFilter}
                    onChange={(e) => setWinnersRoundFilter(e.target.value)}
                    className="h-9 bg-[#141415] border border-[#ededed]/10 text-[#ededed] text-xs font-medium rounded-lg px-3 focus:outline-none focus:border-[#ededed]/30 cursor-pointer"
                  >
                    <option value="all">All Rounds ({pastWinners.length})</option>
                    {distinctWinnerCampaigns.map((cName) => (
                      <option key={cName} value={cName}>{cName}</option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenAddWinnerModal()}
                  className="h-9 px-3.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#0f0f10] font-semibold rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Add Winner</span>
                </button>

                <button
                  type="button"
                  disabled={pastWinners.length === 0}
                  onClick={() => setShowWinnersWhatsAppModal(true)}
                  className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>WhatsApp Winners</span>
                </button>

                <button
                  type="button"
                  disabled={pastWinners.length === 0}
                  onClick={() => handleCopyFullWinnersAnnouncement(filteredWinners)}
                  className="h-9 px-3.5 bg-[#232325] hover:bg-[#2d2d30] text-[#ededed] border border-[#ededed]/10 font-medium rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40"
                  title="Copy announcement text for WhatsApp Status & Groups"
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Copy Announcement</span>
                </button>

                <a
                  href="/lucky-draw/winners"
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 bg-[#141415] hover:bg-[#232325] text-[#a1a1a6] hover:text-[#ededed] border border-[#ededed]/10 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Public Page</span>
                </a>
              </div>
            </div>

            {/* Winners Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredWinners.length === 0 ? (
                <div className="col-span-full bg-[#19191b] border border-[#ededed]/10 rounded-xl p-12 text-center space-y-2.5">
                  <Trophy className="w-8 h-8 text-[#85858b] mx-auto" strokeWidth={1.5} />
                  <p className="text-sm text-[#85858b] font-medium">
                    {pastWinners.length === 0
                      ? 'No winners recorded yet. Spin the wheel to draw your first winner.'
                      : 'No winners found for the selected round.'}
                  </p>
                </div>
              ) : (
                filteredWinners.map((winner) => {
                  const wKey = winner.id || winner.ticketNumber;
                  const isSent = sentWinnerIds.includes(wKey);
                  const rankLabel =
                    winner.rank === 1 ? '1st Prize' :
                    winner.rank === 2 ? '2nd Prize' :
                    winner.rank === 3 ? '3rd Prize' :
                    'Lucky Draw';
                  const rankStyle =
                    winner.rank === 1
                      ? 'bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/30'
                      : winner.rank === 2
                      ? 'bg-[#ededed]/10 text-[#ededed] border-[#ededed]/20'
                      : winner.rank === 3
                      ? 'bg-amber-700/20 text-amber-300 border-amber-600/30'
                      : 'bg-[#141415] text-[#a1a1a6] border-[#ededed]/10';
                  const photos = winner.photos?.length ? winner.photos : (winner.photoUrl ? [winner.photoUrl] : []);
                  const hasPhotos = photos.length > 0;

                  return (
                    <div
                      key={wKey}
                      className="bg-[#19191b] border border-[#ededed]/10 hover:border-[#ededed]/20 p-4 rounded-xl space-y-3.5 transition flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        {/* Top Rank & Ticket */}
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${rankStyle}`}>
                                {winner.rank && winner.rank <= 3 ? (
                                  <Trophy className="w-3 h-3" strokeWidth={1.75} />
                                ) : (
                                  <Gift className="w-3 h-3" strokeWidth={1.75} />
                                )}
                                <span>{rankLabel}</span>
                              </span>
                              <span className="text-[11px] text-[#85858b] truncate max-w-[150px]">
                                {winner.campaignName || `Round #${winner.roundNumber || 1}`}
                              </span>
                            </div>
                            <h4 className="text-base font-semibold text-[#ededed] truncate" title={winner.customerName}>
                              {winner.customerName}
                            </h4>
                          </div>
                          <span className="text-xs font-mono font-medium tabular-nums text-[#f59e0b] bg-[#141415] px-2.5 py-1 rounded-md border border-[#ededed]/10 shrink-0">
                            {winner.ticketNumber}
                          </span>
                        </div>

                        {/* Prize Won Banner */}
                        <div className="bg-[#141415] px-3 py-2 rounded-lg text-xs border border-[#ededed]/8 flex items-center justify-between gap-2">
                          <span className="text-[#85858b] font-medium shrink-0">Prize</span>
                          <span className="text-[#f59e0b] font-semibold truncate text-right">{winner.prizeWon}</span>
                        </div>

                        {/* Winner Photo Preview Thumbnail */}
                        {hasPhotos ? (
                          <div
                            onClick={() => handleOpenPhotoManager(winner)}
                            className="relative rounded-lg overflow-hidden group cursor-pointer border border-[#ededed]/10 bg-[#141415] aspect-[4/3] flex items-center justify-center"
                            title="Click to manage winner photos"
                          >
                            <img
                              src={photos[0]}
                              alt={`Winner ${winner.customerName}`}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-2 right-2 bg-[#0f0f10]/85 text-[#ededed] border border-[#ededed]/15 text-[11px] font-medium px-2 py-0.5 rounded flex items-center gap-1 tabular-nums">
                              <Camera className="w-3 h-3 text-[#f59e0b]" strokeWidth={1.75} />
                              <span>{photos.length} Photo{photos.length > 1 ? 's' : ''}</span>
                            </div>
                            <div className="absolute inset-0 bg-[#0f0f10]/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <span className="text-xs font-medium text-[#ededed] bg-[#19191b] px-3 py-1.5 rounded-lg border border-[#ededed]/15 flex items-center gap-1.5">
                                <Camera className="w-3.5 h-3.5 text-[#f59e0b]" strokeWidth={1.75} />
                                <span>Manage Photos</span>
                              </span>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenPhotoManager(winner)}
                            className="w-full py-2.5 bg-[#141415] hover:bg-[#232325] border border-dashed border-[#ededed]/15 hover:border-[#f59e0b]/40 rounded-lg text-xs font-medium text-[#85858b] hover:text-[#ededed] transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#f59e0b]" strokeWidth={1.75} />
                            <span>Add Ceremony Photo</span>
                          </button>
                        )}

                        {/* Details Info */}
                        <div className="space-y-1.5 text-xs bg-[#141415] border border-[#ededed]/8 rounded-lg p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#85858b]">Location</span>
                            <span className="text-[#ededed] font-medium">{winner.place || 'Hubli'}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#85858b]">Phone</span>
                            <span className="font-mono tabular-nums text-[#ededed]">{winner.customerPhone}</span>
                          </div>
                          {winner.billNumber && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#85858b]">Bill / Invoice</span>
                              <span className="font-mono tabular-nums text-[#a1a1a6]">{winner.billNumber}</span>
                            </div>
                          )}
                          {winner.itemPurchased && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#85858b] shrink-0">Item</span>
                              <span className="text-[#a1a1a6] truncate max-w-[170px] text-right">{winner.itemPurchased}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bottom Action Footer */}
                      <div className="pt-2.5 border-t border-[#ededed]/8 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSendIndividualWinnerWhatsApp(winner)}
                          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            isSent
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                          title={`Send WhatsApp message to ${winner.customerName}`}
                        >
                          {isSent ? (
                            <>
                              <Check className="w-3.5 h-3.5" strokeWidth={2} />
                              <span>Sent</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>WhatsApp</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditWinnerModal(winner)}
                          className="py-2 px-2.5 bg-[#141415] hover:bg-[#232325] text-[#a1a1a6] hover:text-[#ededed] border border-[#ededed]/10 rounded-lg text-xs font-medium transition flex items-center gap-1 cursor-pointer"
                          title="Edit winner details"
                        >
                          <Edit2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPhotoManager(winner)}
                          className="py-2 px-2.5 bg-[#141415] hover:bg-[#232325] text-[#f59e0b] border border-[#ededed]/10 rounded-lg text-xs font-medium transition flex items-center gap-1 cursor-pointer"
                          title="Upload or manage ceremony photos"
                        >
                          <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Photos</span>
                        </button>

                        {winner.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteWinner(winner)}
                            className="p-2 text-[#85858b] hover:text-red-400 hover:bg-red-500/10 rounded-lg transition cursor-pointer"
                            title="Remove winner from archive"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })()}

      {/* ==================================================== */}
      {/* TAB 5: CAMPAIGN SETUP & MULTI-MONTH RESET */}
      {/* ==================================================== */}
      {activeTab === 'campaign' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
          
          {/* Left: General Settings (7 Cols) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" /> Active Campaign Settings
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Campaign Title:
              </label>
              <input
                type="text"
                value={config.campaignName}
                onChange={(e) => setConfig({ ...config, campaignName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Subtitle / Offer Banner:
              </label>
              <input
                type="text"
                value={config.subtitle}
                onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-slate-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Draw Date Text:
                </label>
                <input
                  type="text"
                  value={config.drawDate}
                  onChange={(e) => setConfig({ ...config, drawDate: e.target.value })}
                  placeholder="e.g. 31st October 2026"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Draw Time:
                </label>
                <input
                  type="text"
                  value={config.drawTime}
                  onChange={(e) => setConfig({ ...config, drawTime: e.target.value })}
                  placeholder="e.g. 7:00 PM"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-slate-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Campaign Status:
              </label>
              <select
                value={config.status}
                onChange={(e) => setConfig({ ...config, status: e.target.value as any })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="active">🟢 Active (Accepting Customer Bill Entries)</option>
                <option value="paused">🟡 Paused (Form closed, shows "Coming Soon")</option>
                <option value="completed">🔴 Completed / Drawing Finalized</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>🔑 Store Counter Staff PIN (In-Store Unlock Code):</span>
                <span className="text-[10px] text-slate-400 font-normal">Default: 7890</span>
              </label>
              <input
                type="text"
                maxLength={6}
                value={config.storePin || '7890'}
                onChange={(e) => setConfig({ ...config, storePin: e.target.value })}
                placeholder="e.g. 7890"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                * Store staff enters this PIN on customer's phone when scanning QR code to unlock the form. Prevents fake online entries.
              </span>
            </div>

            {/* Ticket Serial Sequence Settings */}
            <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl space-y-2">
              <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5 text-amber-400" /> Next Ticket Serial Number</span>
                <span className="text-[10px] text-slate-400 font-mono">Format: TB-LUCKY-XXXX (4-Digit)</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-mono font-bold">TB-LUCKY-</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={editingSeq}
                    onChange={(e) => setEditingSeq(e.target.value.replace(/\D/g, ''))}
                    placeholder="0001"
                    className="w-full bg-transparent text-xs text-amber-300 font-mono font-bold focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={isUpdatingSeq}
                  onClick={handleUpdateTicketSequence}
                  className="px-4 py-2 bg-amber-600/20 hover:bg-amber-600/30 disabled:opacity-60 disabled:cursor-not-allowed text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {isUpdatingSeq ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 animate-spin text-amber-300" />
                      <span>Setting...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Set Next Ticket #</span>
                    </>
                  )}
                </button>
              </div>
              <span className="text-[10px] text-slate-400 block">
                * Automatically advances in real-time as tickets are issued (e.g. 0005 → 0006 → 0007). You can also set a custom next ticket number anytime.
              </span>
            </div>

            {/* Prize Tiers Manager */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Prize Tiers ({config.prizes?.length || 0}):
                </label>
                <button
                  type="button"
                  onClick={handleAddPrize}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Prize
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {config.prizes?.map((prize, idx) => (
                  <div key={prize.id || idx} className="flex items-center gap-2 bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <input
                      type="text"
                      value={prize.icon || '🎁'}
                      onChange={(e) => handleUpdatePrize(idx, 'icon', e.target.value)}
                      className="w-10 bg-slate-900 border border-slate-800 rounded p-1 text-center text-sm"
                    />
                    <input
                      type="text"
                      value={prize.subtitle}
                      onChange={(e) => handleUpdatePrize(idx, 'subtitle', e.target.value)}
                      placeholder="e.g. 1st Prize"
                      className="w-28 bg-slate-900 border border-slate-800 rounded p-1 text-xs text-amber-400 font-bold"
                    />
                    <input
                      type="text"
                      value={prize.title}
                      onChange={(e) => handleUpdatePrize(idx, 'title', e.target.value)}
                      placeholder="Prize Title"
                      className="flex-1 bg-slate-900 border border-slate-800 rounded p-1 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePrize(idx)}
                      className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                disabled={isSavingConfig}
                onClick={handleSaveConfig}
                className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
              >
                {isSavingConfig ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-white" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Settings</span>
                  </>
                )}
              </button>
            </div>

          </div>

          {/* Right: Launch / Switch Contest Event (5 Cols) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Launch New Contest Event
            </h3>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              When this contest or month is finished, launch a new named contest event (e.g. Diwali Special, New Year Fest). All past records stay safely archived!
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Active Contest:</span>
                <span className="font-bold text-amber-300 truncate max-w-[160px]">{config.campaignName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Draw Date:</span>
                <span className="font-bold text-white">{config.drawDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Counter QR Code:</span>
                <span className="font-bold text-emerald-400">Permanently Reused</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Past Archives:</span>
                <span className="font-bold text-blue-400">Safely Preserved</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartNextRound}
              className="w-full py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-red-600/20 cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Launch New Contest Event
            </button>
          </div>

        </div>
      )}

      {/* ==================================================== */}
      {/* MANUAL WALK-IN ENTRY MODAL */}
      {/* ==================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full  space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white uppercase font-heading flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                Add Walk-in Customer Entry
              </h3>
              <button 
                onClick={() => !isAddingEntry && setShowAddModal(false)} 
                disabled={isAddingEntry}
                className="text-slate-400 hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualAddEntry} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold uppercase mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  disabled={isAddingEntry}
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Ramesh Patil"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-medium focus:border-slate-600 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold uppercase mb-1">WhatsApp Mobile *</label>
                <input
                  type="tel"
                  required
                  disabled={isAddingEntry}
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-bold focus:border-slate-600 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">City / Place</label>
                  <input
                    type="text"
                    disabled={isAddingEntry}
                    value={newCustPlace}
                    onChange={(e) => setNewCustPlace(e.target.value)}
                    placeholder="Hubli"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-medium focus:border-slate-600 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Bill / Invoice No *</label>
                  <input
                    type="text"
                    required
                    disabled={isAddingEntry}
                    value={newBillNo}
                    onChange={(e) => setNewBillNo(e.target.value)}
                    placeholder="TB-1049"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono font-bold focus:border-slate-600 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold uppercase mb-1">Item Purchased</label>
                <select
                  disabled={isAddingEntry}
                  value={newItemPurchased}
                  onChange={(e) => setNewItemPurchased(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-medium focus:border-slate-600 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="Used Laptop">Used Laptop</option>
                  <option value="New Laptop">New Laptop</option>
                  <option value="Custom Gaming PC">Custom Gaming PC</option>
                  <option value="Prebuilt Desktop PC">Prebuilt Desktop PC</option>
                  <option value="Monitor / Display">Monitor / Display</option>
                  <option value="Accessories / Peripherals">Accessories / Peripherals</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {isAddingEntry && (
                <div className="bg-slate-950 border border-amber-500/20 rounded-lg p-2.5 flex items-center gap-2 text-[11px] text-amber-300 animate-pulse">
                  <RotateCw className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
                  <span>Generating sequential ticket & saving entry to database...</span>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isAddingEntry}
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 font-bold rounded-lg cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingEntry}
                  className="px-5 py-2 bg-slate-100 hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-slate-900 font-bold rounded-lg cursor-pointer flex items-center gap-2 transition"
                >
                  {isAddingEntry ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin text-slate-900" />
                      <span>Saving Entry...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Entry</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* LAUNCH NEW CONTEST EVENT MODAL */}
      {/* ==================================================== */}
      {showNewContestModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 max-w-lg w-full  space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase font-heading">
                    Launch New Contest Event
                  </h3>
                  <p className="text-xs text-slate-400">
                    Create a named lucky draw campaign for your store
                  </p>
                </div>
              </div>
              <button onClick={() => setShowNewContestModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewContest} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-200 font-bold uppercase mb-1.5 flex items-center justify-between">
                  <span>Contest / Event Name *</span>
                  <span className="text-[10px] text-slate-400 font-normal">e.g. Diwali Mega Lucky Draw 2026</span>
                </label>
                <input
                  type="text"
                  required
                  value={newContestName}
                  onChange={(e) => setNewContestName(e.target.value)}
                  placeholder="e.g. Diwali Mega Lucky Draw 2026"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white font-bold focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Draw Date Text</label>
                  <input
                    type="text"
                    value={newContestDrawDate}
                    onChange={(e) => setNewContestDrawDate(e.target.value)}
                    placeholder="e.g. 31st October 2026"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-semibold focus:border-slate-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Draw Time</label>
                  <input
                    type="text"
                    value={newContestDrawTime}
                    onChange={(e) => setNewContestDrawTime(e.target.value)}
                    placeholder="e.g. 7:00 PM"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white font-semibold focus:border-slate-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-1.5 text-[11px] text-slate-400">
                <p className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <Check className="w-3.5 h-3.5" /> All existing entries & past winners remain safely archived.
                </p>
                <p className="flex items-center gap-1.5 text-slate-300">
                  <Check className="w-3.5 h-3.5 text-slate-500" /> Your physical store QR standee will immediately accept entries for this new contest.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isCreatingContest}
                  onClick={() => setShowNewContestModal(false)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 font-bold rounded-xl cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingContest}
                  className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-red-600/20 cursor-pointer flex items-center gap-2 transition"
                >
                  {isCreatingContest ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin text-white" />
                      <span>Activating Contest...</span>
                    </>
                  ) : (
                    <span>🚀 Activate & Start Contest</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SEND WHATSAPP TO ALL WINNERS DISPATCH MODAL */}
      {/* ==================================================== */}
      {showWinnersWhatsAppModal && (() => {
        const distinctWinnerCampaigns = Array.from(
          new Set(pastWinners.map(w => w.campaignName || `Round #${w.roundNumber || 1}`).filter(Boolean))
        );

        const filteredWinners = pastWinners.filter(w => {
          if (winnersRoundFilter === 'all') return true;
          const cName = w.campaignName || `Round #${w.roundNumber || 1}`;
          return cName === winnersRoundFilter;
        });

        return (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 border-2 border-emerald-500/60 rounded-2xl p-5 sm:p-7 max-w-2xl w-full  space-y-5 relative max-h-[90vh] flex flex-col">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white uppercase font-heading">
                      Send WhatsApp Message to Winners
                    </h3>
                    <p className="text-xs text-slate-400">
                      Notify all lucky draw winners of their prizes with customized WhatsApp messages
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowWinnersWhatsAppModal(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Contest Selection & Progress Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-3.5 rounded-2xl border border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 uppercase">Target Contest:</span>
                  <select
                    value={winnersRoundFilter}
                    onChange={(e) => setWinnersRoundFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value="all">All Contests ({pastWinners.length} Winners)</option>
                    {distinctWinnerCampaigns.map((cName) => (
                      <option key={cName} value={cName}>{cName}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="text-slate-400">Progress:</span>
                  <span className="text-emerald-400">
                    {filteredWinners.filter(w => sentWinnerIds.includes(w.id || w.ticketNumber)).length} / {filteredWinners.length} Sent
                  </span>
                </div>
              </div>

              {/* Winners Queue List */}
              <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
                {filteredWinners.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    No winners found in this category.
                  </div>
                ) : (
                  filteredWinners.map((winner) => {
                    const wKey = winner.id || winner.ticketNumber;
                    const isSent = sentWinnerIds.includes(wKey);
                    return (
                      <div
                        key={wKey}
                        className={`p-3.5 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSent
                            ? 'bg-slate-950/90 border-emerald-500/30'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl select-none shrink-0">
                            {winner.rank === 1 ? '🥇' : winner.rank === 2 ? '🥈' : winner.rank === 3 ? '🥉' : '🎁'}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-white">{winner.customerName}</h4>
                              <span className="text-[10px] font-mono text-amber-400 font-extrabold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                {winner.ticketNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 font-semibold mt-0.5">
                              Prize: <span className="text-amber-300 font-bold">{winner.prizeWon}</span>
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              📱 {winner.customerPhone} {winner.place ? `• 📍 ${winner.place}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSendIndividualWinnerWhatsApp(winner)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                              isSent
                                ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 font-extrabold'
                            }`}
                          >
                            {isSent ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                                <span>Sent Again</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" />
                                <span>Send WhatsApp</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Actions Footer */}
              <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                {/* Send Next Unsent Winner Quick Action */}
                {(() => {
                  const nextUnsent = filteredWinners.find(w => !sentWinnerIds.includes(w.id || w.ticketNumber));
                  return (
                    <div>
                      {nextUnsent ? (
                        <button
                          type="button"
                          onClick={() => handleSendIndividualWinnerWhatsApp(nextUnsent)}
                          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>⚡ Send Next: {nextUnsent.customerName} ({nextUnsent.ticketNumber})</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                          <CheckCircle className="w-4 h-4" />
                          <span>All winners have been notified via WhatsApp!</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyFullWinnersAnnouncement(filteredWinners)}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Full List
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWinnersWhatsAppModal(false)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ==================================================== */}
      {/* WINNER PHOTO MANAGEMENT MODAL */}
      {/* ==================================================== */}
      {editingWinnerPhoto && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-7 max-w-xl w-full  space-y-5 relative max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white uppercase font-heading">
                    Manage Winner Photos
                  </h3>
                  <p className="text-xs text-slate-400">
                    Upload prize distribution ceremony or handover photos
                  </p>
                </div>
              </div>
              <button 
                onClick={() => !isSavingWinnerPhotos && setEditingWinnerPhoto(null)} 
                disabled={isSavingWinnerPhotos}
                className="text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Winner Summary Banner */}
            <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800/90 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">
                    {editingWinnerPhoto.rank === 1 ? '🥇' : editingWinnerPhoto.rank === 2 ? '🥈' : editingWinnerPhoto.rank === 3 ? '🥉' : '🎁'}
                  </span>
                  <strong className="text-sm font-semibold text-white">{editingWinnerPhoto.customerName}</strong>
                </div>
                <span className="text-xs text-amber-400 font-bold block mt-0.5">
                  Prize: {editingWinnerPhoto.prizeWon}
                </span>
              </div>
              <span className="font-mono text-xs text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 font-bold">
                {editingWinnerPhoto.ticketNumber}
              </span>
            </div>

            {/* Image Upload Component */}
            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Winner Ceremony & Handover Photos:
              </label>
              
              <ImageUpload
                images={winnerPhotoList}
                onChange={(newUrls) => setWinnerPhotoList(newUrls)}
                maxImages={6}
              />

              <p className="text-[11px] text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800/60 leading-relaxed">
                💡 <strong className="text-slate-300">Tip:</strong> These photos will appear on the public <span className="text-amber-400 font-bold">Lucky Draw Hall of Fame</span> (/lucky-draw/winners) with interactive full-screen zoom for customers.
              </p>
            </div>

            {/* Modal Actions Footer */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                disabled={isSavingWinnerPhotos}
                onClick={() => setEditingWinnerPhoto(null)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-bold rounded-xl text-xs cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingWinnerPhotos}
                onClick={handleSaveWinnerPhotos}
                className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition"
              >
                {isSavingWinnerPhotos ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Saving Photos...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Photos</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* ADD / RESTORE WINNER MODAL */}
      {/* ==================================================== */}
      {showAddWinnerModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-7 max-w-xl w-full  space-y-5 my-8 relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white uppercase font-heading">
                    Add / Restore Winner
                  </h3>
                  <p className="text-xs text-slate-400">
                    Restore a deleted winner or manually record a winner into the archive
                  </p>
                </div>
              </div>
              <button 
                onClick={() => !isSavingWinner && setShowAddWinnerModal(false)} 
                disabled={isSavingWinner}
                className="text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWinnerToArchive} className="overflow-y-auto space-y-4 flex-1 pr-1">
              {/* Source Mode Toggle */}
              <div className="bg-slate-950 p-1.5 rounded-xl border border-slate-800 grid grid-cols-2 gap-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setWinnerSourceMode('from_entry')}
                  className={`py-2 px-3 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    winnerSourceMode === 'from_entry'
                      ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Select Registered Customer
                </button>
                <button
                  type="button"
                  onClick={() => setWinnerSourceMode('manual')}
                  className={`py-2 px-3 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    winnerSourceMode === 'manual'
                      ? 'bg-amber-500 text-slate-950 shadow-md font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" /> Type Custom Details
                </button>
              </div>

              {/* If Mode is from_entry: Customer Entry Dropdown Search */}
              {winnerSourceMode === 'from_entry' && (
                <div className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Search & Select Customer from Entries Ledger:
                  </label>
                  <select
                    value={selectedEntryId}
                    onChange={(e) => handleSelectEntryForWinner(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value="">-- Choose from {entries.length} Registered Customer Entries --</option>
                    {entries.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.ticketNumber} • {e.customerName} ({e.customerPhone}) • {e.itemPurchased || 'Item'} • Bill: {e.billNumber || 'N/A'}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400">
                    Selecting a customer automatically autofills their ticket number, phone, and invoice data below.
                  </p>
                </div>
              )}

              {/* Customer Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Winning Ticket Number: *
                  </label>
                  <input
                    type="text"
                    required
                    value={winnerTicketNumber}
                    onChange={(e) => setWinnerTicketNumber(e.target.value)}
                    placeholder="e.g. TB-2026-1001"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Customer Full Name: *
                  </label>
                  <input
                    type="text"
                    required
                    value={winnerCustomerName}
                    onChange={(e) => setWinnerCustomerName(e.target.value)}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    WhatsApp Mobile:
                  </label>
                  <input
                    type="text"
                    value={winnerCustomerPhone}
                    onChange={(e) => setWinnerCustomerPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    City / Place:
                  </label>
                  <input
                    type="text"
                    value={winnerPlace}
                    onChange={(e) => setWinnerPlace(e.target.value)}
                    placeholder="e.g. Hubli / Dharwad"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Bill / Invoice Number:
                  </label>
                  <input
                    type="text"
                    value={winnerBillNumber}
                    onChange={(e) => setWinnerBillNumber(e.target.value)}
                    placeholder="e.g. INV-2026-89"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Item Purchased:
                  </label>
                  <input
                    type="text"
                    value={winnerItemPurchased}
                    onChange={(e) => setWinnerItemPurchased(e.target.value)}
                    placeholder="e.g. Dell Latitude Laptop / Gaming PC"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Prize & Contest Details */}
              <div className="border-t border-slate-800 pt-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                      Prize Rank:
                    </label>
                    <select
                      value={winnerRank}
                      onChange={(e) => {
                        const rank = Number(e.target.value);
                        setWinnerRank(rank);
                        const matchingPrize = config.prizes?.find(p => p.rank === rank);
                        if (matchingPrize) {
                          setWinnerPrizeWon(matchingPrize.title);
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value={1}>🥇 1st Prize Winner</option>
                      <option value={2}>🥈 2nd Prize Winner</option>
                      <option value={3}>🥉 3rd Prize Winner</option>
                      <option value={4}>🎁 4th Prize Winner</option>
                      <option value={5}>🎁 5th Prize Winner</option>
                      <option value={6}>🎁 Special Winner</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                      Prize Won Title: *
                    </label>
                    <input
                      type="text"
                      required
                      value={winnerPrizeWon}
                      onChange={(e) => setWinnerPrizeWon(e.target.value)}
                      placeholder="e.g. RGB Mechanical Gaming Keyboard & Mouse Kit"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Contest / Campaign:
                    </label>
                    <input
                      type="text"
                      value={winnerCampaignName}
                      onChange={(e) => setWinnerCampaignName(e.target.value)}
                      placeholder="e.g. Tech Beast In-Store Mega Lucky Draw"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Drawn Date:
                    </label>
                    <input
                      type="datetime-local"
                      value={winnerDrawnAt}
                      onChange={(e) => setWinnerDrawnAt(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={isSavingWinner}
                  onClick={() => setShowAddWinnerModal(false)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-bold rounded-xl text-xs cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingWinner}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition"
                >
                  {isSavingWinner ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Saving to Archive...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>Save & Restore Winner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* EDIT WINNER DETAILS MODAL */}
      {/* ==================================================== */}
      {editingWinnerRecord && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-7 max-w-lg w-full  space-y-5 my-8 relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white uppercase font-heading">
                    Edit Winner Details
                  </h3>
                  <p className="text-xs text-slate-400">
                    Update winner name, prize, or contact info
                  </p>
                </div>
              </div>
              <button 
                onClick={() => !isSavingEditWinner && setEditingWinnerRecord(null)} 
                disabled={isSavingEditWinner}
                className="text-slate-400 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedWinner} className="overflow-y-auto space-y-4 flex-1 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Ticket Number:
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWinnerRecord.ticketNumber}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, ticketNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Customer Name:
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWinnerRecord.customerName}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, customerName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    WhatsApp Phone:
                  </label>
                  <input
                    type="text"
                    value={editingWinnerRecord.customerPhone}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, customerPhone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    City / Place:
                  </label>
                  <input
                    type="text"
                    value={editingWinnerRecord.place || ''}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, place: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Bill / Invoice:
                  </label>
                  <input
                    type="text"
                    value={editingWinnerRecord.billNumber || ''}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, billNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Item Purchased:
                  </label>
                  <input
                    type="text"
                    value={editingWinnerRecord.itemPurchased || ''}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, itemPurchased: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                    Rank:
                  </label>
                  <select
                    value={editingWinnerRecord.rank || 1}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, rank: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value={1}>🥇 1st Prize</option>
                    <option value={2}>🥈 2nd Prize</option>
                    <option value={3}>🥉 3rd Prize</option>
                    <option value={4}>🎁 4th Prize</option>
                    <option value={5}>🎁 5th Prize</option>
                    <option value={6}>🎁 Special</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                    Prize Won:
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWinnerRecord.prizeWon}
                    onChange={(e) => setEditingWinnerRecord({ ...editingWinnerRecord, prizeWon: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={isSavingEditWinner}
                  onClick={() => setEditingWinnerRecord(null)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-bold rounded-xl text-xs cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEditWinner}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition"
                >
                  {isSavingEditWinner ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Updating Winner...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
