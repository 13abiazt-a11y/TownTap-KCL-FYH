import React, { useState, useEffect, useMemo } from 'react';
import { View, TaskStatus } from './types';
import type { Task, User, BarterItem, Event, BarterCategory, Offer, Conversation, Message } from './types';
import DistressButton from './components/DistressButton';
import Modal from './components/Modal';

// --- Helper Functions ---
const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // in metres
};

const userColors = ['border-cyan-400', 'border-violet-400', 'border-emerald-400', 'border-amber-400', 'border-pink-400', 'border-sky-400', 'border-lime-400', 'border-rose-400'];
const getUserColor = (userId: string) => {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
        hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % userColors.length);
    return userColors[index];
};


// Mock Data
const mockUsers: User[] = [
  { id: 'u1', name: 'Alice', email: 'alice@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=alice', neighborhood: 'Downtown', latitude: 34.0522, longitude: -118.2437, radius: 1500 },
  { id: 'u2', name: 'Bob', email: 'bob@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=bob', neighborhood: 'Echo Park', latitude: 34.0622, longitude: -118.2537, radius: 2000 },
  { id: 'u3', name: 'Charlie', email: 'charlie@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=charlie', neighborhood: 'Downtown', latitude: 34.0422, longitude: -118.2337, radius: 1000 },
  { id: 'u4', name: 'Diana', email: 'diana@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=diana', neighborhood: 'Burbank', latitude: 34.1522, longitude: -118.3437, radius: 5000 }, // Further away
  { id: 'u5', name: 'Eve', email: 'eve@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=eve', neighborhood: 'Silver Lake', latitude: 34.0550, longitude: -118.2450, radius: 1200 },
  { id: 'u6', name: 'Frank', email: 'frank@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=frank', neighborhood: 'Little Tokyo', latitude: 34.0488, longitude: -118.2481, radius: 1800 },
  { id: 'u7', name: 'Grace', email: 'grace@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=grace', neighborhood: 'Arts District', latitude: 34.0581, longitude: -118.2399, radius: 2500 },
  { id: 'u8', name: 'Henry', email: 'henry@example.com', password: 'password', avatar: 'https://i.pravatar.cc/150?u=henry', neighborhood: 'Westlake', latitude: 34.0515, longitude: -118.2510, radius: 800 },
];


const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(18, 0, 0);

const twoDaysFromNow = new Date();
twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);
twoDaysFromNow.setHours(20, 0, 0);

const threeDaysFromNow = new Date();
threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
threeDaysFromNow.setHours(19, 0, 0);

const nextWeek = new Date();
nextWeek.setDate(nextWeek.getDate() + 7);
nextWeek.setHours(10, 30, 0);


const mockTasks: Task[] = [
  { id: 't1', title: 'Pick up groceries', description: 'Need milk, bread, and eggs from the local store.', createdBy: mockUsers[0], status: TaskStatus.OPEN, amount: 5.50, isFunded: true },
  { id: 't2', title: 'Meds pickup from pharmacy', description: 'Prescription for John Doe at City Pharmacy.', createdBy: mockUsers[1], status: TaskStatus.IN_PROGRESS, assignedTo: mockUsers[2], amount: 3.00, isFunded: true },
  { id: 't3', title: 'Water my plants', description: 'Going out of town for the weekend, need someone to water my indoor plants.', createdBy: mockUsers[4], status: TaskStatus.OPEN, amount: 10.00, isFunded: true },
  { id: 't4', title: 'Dog walking for a pug', description: 'Need someone to walk my pug, Winston, for 30 minutes this evening.', createdBy: mockUsers[5], status: TaskStatus.OPEN, amount: 15.00, isFunded: true },
  { id: 't5', title: 'Assemble an IKEA bookshelf', description: 'I have the instructions and all the parts, just need an extra pair of hands!', createdBy: mockUsers[6], status: TaskStatus.OPEN, amount: 25.00, isFunded: true },
  { id: 't6', title: 'Post office run', description: 'Need a small package dropped off at the post office before 5 PM.', createdBy: mockUsers[7], status: TaskStatus.COMPLETED, assignedTo: mockUsers[0], amount: 4.00, isFunded: true },
];

const mockBarterItems: BarterItem[] = [
  { id: 'b1', name: 'Fresh Sourdough Loaf', description: 'Baked this morning, have an extra loaf!', imageUrl: 'https://picsum.photos/seed/sourdough/400/300', owner: mockUsers[2], desiredTrade: 'Homemade jam or fresh eggs', expiryDate: new Date(Date.now() + 86400000 * 2).toISOString(), type: 'barter', status: 'available' },
  { id: 'b2', name: 'Bundle of Fresh Mint', description: 'My mint plant is overflowing! Great for tea or cooking.', imageUrl: 'https://picsum.photos/seed/mint/400/300', owner: mockUsers[0], expiryDate: new Date(Date.now() + 86400000 * 5).toISOString(), type: 'giveaway', category: 'Food', status: 'available' },
  { id: 'b3', name: 'Toddler Winter Coat', description: 'Size 2T, good condition.', imageUrl: 'https://picsum.photos/seed/coat/400/300', owner: mockUsers[1], type: 'giveaway', category: 'Clothes', status: 'available'},
  { id: 'b4', name: 'Old Armchair', description: 'Very comfy, but has some cat scratches.', imageUrl: 'https://picsum.photos/seed/armchair/400/300', owner: mockUsers[3], type: 'giveaway', category: 'Furniture', status: 'available'}, // From Diana (far away)
  { id: 'b5', name: 'Set of 4 Dining Chairs', description: 'Wooden chairs, sturdy but could use a new coat of paint.', imageUrl: 'https://picsum.photos/seed/chairs/400/300', owner: mockUsers[5], type: 'giveaway', category: 'Furniture', status: 'available'},
  { id: 'b6', name: 'Graphic Designer Services', description: 'Willing to design a flyer or logo in exchange for a home-cooked meal.', imageUrl: 'https://picsum.photos/seed/design/400/300', owner: mockUsers[6], type: 'barter', desiredTrade: 'A nice dinner', status: 'available' },
  { id: 'b7', name: 'Jar of Kombucha Scoby', description: 'Start your own kombucha brewing journey!', imageUrl: 'https://picsum.photos/seed/scoby/400/300', owner: mockUsers[4], type: 'giveaway', category: 'Food', expiryDate: new Date(Date.now() + 86400000 * 14).toISOString(), status: 'available' },
  { id: 'b8', name: 'Collection of Sci-Fi Novels', description: 'About 10 paperbacks. Mostly from the 90s.', imageUrl: 'https://picsum.photos/seed/books/400/300', owner: mockUsers[7], type: 'giveaway', category: 'Other', status: 'available'},
  { id: 'b9', name: 'Lightly used Yoga Mat', description: 'Clean and in great condition. I upgraded to a new one.', imageUrl: 'https://picsum.photos/seed/yoga/400/300', owner: mockUsers[0], type: 'barter', desiredTrade: 'A bag of coffee beans', status: 'available' },
  { id: 'b10', name: 'Computer Monitor', description: '24-inch Dell monitor, works perfectly. HDMI cable included.', imageUrl: 'https://picsum.photos/seed/monitor/400/300', owner: mockUsers[2], type: 'giveaway', category: 'Other', status: 'available' },
];

const mockEvents: Event[] = [
  { id: 'h1', title: "Community Potluck", location: "Central Park Pavilion", creator: mockUsers[1], participants: [mockUsers[1]], eventDate: tomorrow.toISOString() },
  { id: 'h2', title: "Morning Yoga Session", location: "Willow Creek Park", creator: mockUsers[0], participants: [mockUsers[0], mockUsers[2]], eventDate: twoDaysFromNow.toISOString() },
  { id: 'h3', title: "Board Game Night", location: "Community Clubhouse", creator: mockUsers[4], participants: [mockUsers[4]], eventDate: threeDaysFromNow.toISOString() },
  { id: 'h4', title: "Neighborhood Cleanup", location: "Meet at the town square", creator: mockUsers[6], participants: [mockUsers[6]], eventDate: nextWeek.toISOString() },
  { id: 'h5', title: "Saturday Farmer's Market Meetup", location: "Stall 12, City Market", creator: mockUsers[7], participants: [mockUsers[7]], eventDate: new Date(Date.now() + 86400000 * 4).toISOString() },
  { id: 'h6', title: "Open Mic Night", location: "The Corner Cafe", creator: mockUsers[5], participants: [mockUsers[5]], eventDate: new Date(Date.now() + 86400000 * 10).toISOString() },
];

const mockConversations: Conversation[] = [
    {
        id: 'c1',
        participants: [mockUsers[0], mockUsers[1]], // Alice and Bob
        messages: [
            { id: 'm1', sender: mockUsers[0], text: 'Hey Bob, thanks for creating the potluck event! Looking forward to it.', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
            { id: 'm2', sender: mockUsers[1], text: 'Hey Alice! Glad you can make it. It should be a lot of fun.', timestamp: new Date(Date.now() - 86300000 * 2).toISOString() },
        ],
    },
    {
        id: 'c2',
        participants: [mockUsers[0], mockUsers[2]], // Alice and Charlie
        messages: [
            { id: 'm3', sender: mockUsers[2], text: 'That sourdough you offered for barter looks amazing!', timestamp: new Date(Date.now() - 3600000).toISOString() },
        ],
    },
];

// --- Helper Components ---
const CountdownTimer: React.FC<{ targetDate: string }> = ({ targetDate }) => {
    const calculateTimeLeft = () => {
        const difference = +new Date(targetDate) - +new Date();
        if (difference <= 0) return null;

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        return { days, hours, minutes };
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    useEffect(() => {
        const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 60000); // Update every minute
        return () => clearInterval(timer);
    }, [targetDate]);

    if (!timeLeft) {
        return <div className="text-sm text-green-600 font-semibold">Event is happening now!</div>;
    }

    return (
        <div className="text-sm text-red-600 font-semibold">
            RSVP ends in: {timeLeft.days > 0 && `${timeLeft.days}d `}{timeLeft.hours > 0 && `${timeLeft.hours}h `}{`${timeLeft.minutes}m`}
        </div>
    );
};

const Header: React.FC<{ onMenuClick: () => void; currentUser: User | null }> = ({ onMenuClick, currentUser }) => (
  <header className="bg-white shadow-md sticky top-0 z-20">
    <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="text-gray-600 hover:text-teal-500 text-2xl" aria-label="Open menu">
          <i className="fas fa-bars"></i>
        </button>
        {currentUser ? (
          <div className="flex items-center gap-3">
            <img src={currentUser.avatar} alt={currentUser.name} className={`w-10 h-10 rounded-full object-cover border-2 ${getUserColor(currentUser.id)}`}/>
            <div className="font-semibold text-gray-800 hidden sm:block">
              <span>{currentUser.name}</span>
              <span className="text-gray-500 font-normal"> - {currentUser.neighborhood}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <i className="fas fa-hands-helping text-3xl text-teal-500"></i>
            <h1 className="text-2xl font-bold text-gray-800">TownTap</h1>
          </div>
        )}
      </div>
      <DistressButton />
    </div>
  </header>
);

const SideMenu: React.FC<{ isOpen: boolean; setView: (view: View) => void; activeView: View; onClose: () => void; onLogout: () => void; }> = ({ isOpen, setView, activeView, onClose, onLogout }) => {
    const menuItems = [
        { view: View.HOME, icon: 'fa-home', label: 'Home' },
        { view: View.MESSAGING, icon: 'fa-comments', label: 'Messages' },
        { view: View.EVENTS, icon: 'fa-calendar-check', label: 'Events' },
        { view: View.BARTER, icon: 'fa-exchange-alt', label: 'Community Exchange' },
        { view: View.REQUESTS, icon: 'fa-tasks', label: 'Requests' },
        { view: View.PROFILE, icon: 'fa-user-circle', label: 'Profile' },
    ];
    
    const handleNavigation = (view: View) => {
        setView(view);
        onClose();
    };

    return (
        <>
            <div className={`fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose}></div>
            <div className={`fixed top-0 left-0 h-full bg-white w-64 shadow-lg z-40 transform transition-transform flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="p-5 border-b flex items-center gap-3">
                    <i className="fas fa-hands-helping text-2xl text-teal-500"></i>
                    <h2 className="text-xl font-bold text-gray-800">TownTap</h2>
                </div>
                <nav className="mt-5 flex-grow">
                    {menuItems.map(item => (
                        <button
                            key={item.view}
                            onClick={() => handleNavigation(item.view)}
                            className={`w-full text-left flex items-center gap-4 px-5 py-3 transition-colors duration-200 ${activeView === item.view ? 'bg-teal-50 text-teal-600 font-semibold' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            <i className={`fas ${item.icon} w-6 text-center`}></i>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>
                <div className="p-5 border-t">
                     <button
                        onClick={onLogout}
                        className="w-full text-left flex items-center gap-4 px-5 py-3 transition-colors duration-200 text-gray-600 hover:bg-gray-100 rounded-md"
                    >
                        <i className="fas fa-sign-out-alt w-6 text-center"></i>
                        <span>Logout</span>
                    </button>
                </div>
            </div>
        </>
    );
};

const CATEGORY_COLORS: { [key in BarterCategory]: string } = {
  Food: 'bg-green-100 text-green-800 border-green-500',
  Furniture: 'bg-yellow-100 text-yellow-800 border-yellow-500',
  Clothes: 'bg-blue-100 text-blue-800 border-blue-500',
  Other: 'bg-gray-100 text-gray-800 border-gray-500',
};

const AddItemDropdown: React.FC<{ onSelect: (type: 'barter' | 'giveaway') => void }> = ({ onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)} className="bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600 flex items-center gap-2">
        <i className="fas fa-plus"></i> Add Item <i className={`fas fa-chevron-down transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10">
          <button onClick={() => { onSelect('barter'); setIsOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
            <i className="fas fa-exchange-alt mr-2"></i>Add Barter
          </button>
          <button onClick={() => { onSelect('giveaway'); setIsOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
            <i className="fas fa-gift mr-2"></i>Add Giveaway
          </button>
        </div>
      )}
    </div>
  );
};


// --- Main App Component ---
const App: React.FC = () => {
  const [view, setView] = useState<View>(View.HOME);
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentScreen, setCurrentScreen] = useState<'login' | 'signup' | 'app'>('login');
  
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [barterItems, setBarterItems] = useState<BarterItem[]>(mockBarterItems);
  const [events, setEvents] = useState<Event[]>(mockEvents);
  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemTypeToAdd, setItemTypeToAdd] = useState<'barter' | 'giveaway'>('barter');

  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<BarterItem | null>(null);

  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<Omit<Task, 'id'> | null>(null);

  const [barterSort, setBarterSort] = useState<'newest' | 'expiry'>('newest');

  // Filtered data based on current user's location and radius
  const localEvents = useMemo(() => currentUser ? events.filter(event => event.creator.latitude && event.creator.longitude && currentUser.latitude && currentUser.longitude && haversineDistance(currentUser.latitude, currentUser.longitude, event.creator.latitude, event.creator.longitude) <= currentUser.radius) : [], [events, currentUser]);
  const localTasks = useMemo(() => currentUser ? tasks.filter(task => task.createdBy.latitude && task.createdBy.longitude && currentUser.latitude && currentUser.longitude && haversineDistance(currentUser.latitude, currentUser.longitude, task.createdBy.latitude, task.createdBy.longitude) <= currentUser.radius) : [], [tasks, currentUser]);
  const localBarterItems = useMemo(() => currentUser ? barterItems.filter(item => item.owner.latitude && item.owner.longitude && currentUser.latitude && currentUser.longitude && haversineDistance(currentUser.latitude, currentUser.longitude, item.owner.latitude, item.owner.longitude) <= currentUser.radius) : [], [barterItems, currentUser]);

  const sortedBarterItems = useMemo(() => {
    const sorted = [...localBarterItems];
    if (barterSort === 'expiry') {
        sorted.sort((a, b) => {
            if (!a.expiryDate) return 1;
            if (!b.expiryDate) return -1;
            return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
        });
    }
    return sorted;
  }, [localBarterItems, barterSort]);

  // --- Auth Handlers ---
  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      const email = formData.get('email') as string;
      const password = formData.get('password') as string;
      const user = users.find(u => u.email === email && u.password === password);
      if (user) {
          setCurrentUser(user);
          setCurrentScreen('app');
          setView(View.HOME);
      } else {
          alert('Invalid credentials');
      }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentScreen('login');
  };

  // Other handlers from previous steps
  
  const handleOpenItemModal = (type: 'barter' | 'giveaway') => {
      setItemTypeToAdd(type);
      setIsItemModalOpen(true);
  };

  const handleOpenClaimModal = (item: BarterItem) => {
    setSelectedItem(item);
    setIsClaimModalOpen(true);
  };
  
  const handleOpenTradeModal = (item: BarterItem) => {
    setSelectedItem(item);
    setIsTradeModalOpen(true);
  };

  const sendMessage = (recipient: User, messageText: string) => {
    if (!currentUser) return;

    const newMessage: Message = {
        id: `m${Date.now()}`,
        sender: currentUser,
        text: messageText,
        timestamp: new Date().toISOString(),
    };

    let conversation = conversations.find(c =>
        c.participants.length === 2 &&
        c.participants.some(p => p.id === currentUser.id) &&
        c.participants.some(p => p.id === recipient.id)
    );

    if (conversation) {
        setConversations(prev =>
            prev.map(c =>
                c.id === conversation!.id
                    ? { ...c, messages: [...c.messages, newMessage] }
                    : c
            )
        );
    } else {
        const newConversation: Conversation = {
            id: `c${Date.now()}`,
            participants: [currentUser, recipient],
            messages: [newMessage],
        };
        setConversations(prev => [...prev, newConversation]);
    }
  };

  const handleConfirmClaim = () => {
    if (!selectedItem || !currentUser) return;
    sendMessage(selectedItem.owner, `${currentUser.name} has claimed your giveaway item: "${selectedItem.name}". You can coordinate the pickup here.`);
    setBarterItems(prevItems => prevItems.filter(item => item.id !== selectedItem.id));
    setIsClaimModalOpen(false);
    setSelectedItem(null);
    alert(`Item claimed! A message has been sent to ${selectedItem.owner.name}.`);
  };

  const handleConfirmTrade = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!selectedItem || !currentUser) return;
      const formData = new FormData(e.currentTarget);
      const message = formData.get('tradeOffer') as string;
      sendMessage(selectedItem.owner, `${currentUser.name} has sent a trade offer for your item "${selectedItem.name}".\n\nTheir message: "${message}"`);
      setBarterItems(prevItems => prevItems.filter(item => item.id !== selectedItem.id));
      setIsTradeModalOpen(false);
      setSelectedItem(null);
      alert(`Offer sent! A message has been sent to ${selectedItem.owner.name}.`);
  };

  const handleClaimTask = (taskToClaim: Task) => {
    if (!currentUser) return;
    sendMessage(taskToClaim.createdBy, `${currentUser.name} has claimed your request: "${taskToClaim.title}". You can coordinate the details here.`);
    setTasks(prevTasks => prevTasks.map(task => task.id === taskToClaim.id ? { ...task, status: TaskStatus.IN_PROGRESS, assignedTo: currentUser } : task));
    alert(`Task claimed! A message has been sent to ${taskToClaim.createdBy.name}. You can find this task under the 'Requests' tab to manage its status.`);
  };
  
  const handleMarkAsComplete = (taskToComplete: Task) => {
      setTasks(prevTasks => prevTasks.map(task => 
          task.id === taskToComplete.id ? { ...task, status: TaskStatus.COMPLETED } : task
      ));
      alert('Task marked as complete! The requester will be notified to confirm and release payment.');
  };

  const handleConfirmAndPay = (taskToPay: Task) => {
      if (!taskToPay.assignedTo) return;
      alert(`Confirmation successful!\n\nStripe is now processing a payout of £${taskToPay.amount.toFixed(2)} to ${taskToPay.assignedTo.name}.`);
      setTasks(prevTasks => prevTasks.filter(task => task.id !== taskToPay.id));
  };


  const handleGoogleCalendar = (event: Event) => {
      const formatDate = (date: Date) => date.toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z';
      const startDate = new Date(event.eventDate);
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
      const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${formatDate(startDate)}/${formatDate(endDate)}&details=${encodeURIComponent(`Joining the TownTap event: "${event.title}" hosted by ${event.creator.name}.`)}&location=${encodeURIComponent(event.location)}`;
      window.open(url, '_blank');
  };

  const handleJoinEvent = (eventToJoin: Event) => {
    if (!currentUser || eventToJoin.participants.some(p => p.id === currentUser.id)) return;
    setEvents(prevEvents => prevEvents.map(event => event.id === eventToJoin.id ? { ...event, participants: [...event.participants, currentUser] } : event));
    sendMessage(eventToJoin.creator, `${currentUser.name} has joined your event: "${eventToJoin.title}"`);
    alert(`You've joined "${eventToJoin.title}"! A message has been sent to the host.`);
  };
  
  const createEvent = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if(!currentUser) return;
      const formData = new FormData(e.currentTarget);
      const newEvent: Event = {
          id: `e${Date.now()}`,
          title: formData.get('title') as string,
          location: formData.get('location') as string,
          eventDate: new Date(formData.get('eventDate') as string).toISOString(),
          creator: currentUser,
          participants: [currentUser],
      };
      setEvents(prev => [newEvent, ...prev]);
      setIsEventModalOpen(false);
  };
  
  const createRequest = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if(!currentUser) return;
      const formData = new FormData(e.currentTarget);
      const newRequestData: Omit<Task, 'id'> = {
          title: formData.get('title') as string,
          description: formData.get('description') as string,
          amount: parseFloat(formData.get('amount') as string),
          createdBy: currentUser,
          status: TaskStatus.OPEN,
          isFunded: false,
      };
      setPendingRequest(newRequestData);
      setIsRequestModalOpen(false);
      setIsStripeModalOpen(true);
  };

  const handleStripePaymentSuccess = () => {
    if (!pendingRequest) return;
    const fullyFundedRequest: Task = {
        ...pendingRequest,
        id: `t${Date.now()}`,
        isFunded: true,
    };
    setTasks(prev => [fullyFundedRequest, ...prev]);
    setIsStripeModalOpen(false);
    setPendingRequest(null);
    alert('Payment successful! Your request has been funded and is now live.');
  };

  const createItem = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if(!currentUser) return;
      const formData = new FormData(e.currentTarget);
      const imageFile = formData.get('image') as File;
      const imageUrl = imageFile && imageFile.size > 0 ? URL.createObjectURL(imageFile) : `https://picsum.photos/seed/${Date.now()}/400/300`;
      const expiryDateValue = formData.get('expiryDate') as string;
      const newItem: BarterItem = {
          id: `b${Date.now()}`,
          name: formData.get('name') as string,
          description: formData.get('description') as string,
          imageUrl: imageUrl,
          owner: currentUser,
          type: itemTypeToAdd,
          status: 'available',
          category: formData.get('category') as BarterCategory | undefined,
          expiryDate: expiryDateValue ? new Date(expiryDateValue).toISOString() : undefined,
      };
      setBarterItems(prev => [newItem, ...prev]);
      setIsItemModalOpen(false);
  };
  
    const StripeModal: React.FC<{ isOpen: boolean; onClose: () => void; onPaymentSuccess: () => void; amount: number | undefined; }> = ({ isOpen, onClose, onPaymentSuccess, amount }) => {
        if (!isOpen) return null;

        const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            // In a real app, you would process the payment with Stripe here.
            // For this simulation, we'll just call the success handler.
            onPaymentSuccess();
        };

        return (
            <Modal isOpen={isOpen} onClose={onClose} title="Fund Your Request">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="bg-gray-100 p-4 rounded-lg text-center">
                        <p className="text-gray-600">You are about to fund this request for</p>
                        <p className="text-3xl font-bold text-gray-800">£{amount?.toFixed(2)}</p>
                    </div>
                    <div>
                        <label htmlFor="card-number" className="block text-sm font-medium text-gray-700">Card Number</label>
                        <input type="text" id="card-number" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="4242 4242 4242 4242" required />
                    </div>
                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label htmlFor="expiry-date" className="block text-sm font-medium text-gray-700">Expiry Date</label>
                            <input type="text" id="expiry-date" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="MM / YY" required />
                        </div>
                        <div className="flex-1">
                            <label htmlFor="cvc" className="block text-sm font-medium text-gray-700">CVC</label>
                            <input type="text" id="cvc" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="123" required />
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 text-center"><i className="fas fa-lock mr-1"></i> This is a simulated secure payment.</p>
                    <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-blue-700">
                        Pay £{amount?.toFixed(2)}
                    </button>
                </form>
            </Modal>
        );
    };

  const ProfileView: React.FC = () => {
    if (!currentUser) return null;
    const [isVerifying, setIsVerifying] = useState(false);
    const handleVerifyLocation = () => {
        setIsVerifying(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setCurrentUser(prev => prev ? { ...prev, latitude: position.coords.latitude, longitude: position.coords.longitude } : null);
                alert("Location updated!");
                setIsVerifying(false);
            },
            (error) => { alert(`Error getting location: ${error.message}`); setIsVerifying(false); }
        );
    };
    const handleProfileUpdate = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const name = formData.get('name') as string;
        const radius = parseInt(formData.get('radius') as string, 10);
        setCurrentUser(prev => prev ? { ...prev, name, radius } : null);
        alert("Profile updated!");
    };
    return (
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-6">Your Profile</h2>
            <div className="flex items-center gap-6 mb-8">
                <img src={currentUser.avatar} alt={currentUser.name} className={`w-24 h-24 rounded-full object-cover border-4 ${getUserColor(currentUser.id)}`}/>
                <div>
                    <h3 className="text-xl font-bold">{currentUser.name}</h3>
                    <p className="text-gray-500">{currentUser.email}</p>
                    <p className="text-gray-600 font-semibold">{currentUser.neighborhood}</p>
                </div>
            </div>
            <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">Display Name</label>
                    <input type="text" name="name" id="name" defaultValue={currentUser.name} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" />
                </div>
                <div>
                    <label htmlFor="radius" className="block text-sm font-medium text-gray-700">Neighborhood Radius (meters)</label>
                    <input type="number" name="radius" id="radius" defaultValue={currentUser.radius} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" />
                    <p className="text-xs text-gray-500 mt-1">E.g., 1500 meters is about a 15-20 minute walk.</p>
                </div>
                 <div className="border-t pt-6">
                    <p className="block text-sm font-medium text-gray-700">Location</p>
                    <div className="mt-2 flex items-center justify-between bg-gray-50 p-3 rounded-md">
                        {currentUser.latitude && currentUser.longitude ? (
                            <p className="text-sm text-gray-600">Verified: {currentUser.latitude.toFixed(4)}, {currentUser.longitude.toFixed(4)}</p>
                        ) : (
                            <p className="text-sm text-red-600">Location not verified.</p>
                        )}
                        <button type="button" onClick={handleVerifyLocation} disabled={isVerifying} className="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-blue-600 disabled:bg-gray-400">
                           {isVerifying ? 'Verifying...' : 'Verify Now'}
                        </button>
                    </div>
                </div>
                <button type="submit" className="w-full bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600"> Update Profile </button>
            </form>
        </div>
    );
  };

  const MessagingView: React.FC = () => {
    if (!currentUser) return null;
    const myConversations = useMemo(() => conversations.filter(c => c.participants.some(p => p.id === currentUser.id)).sort((a, b) => new Date(b.messages[b.messages.length - 1].timestamp).getTime() - new Date(a.messages[a.messages.length - 1].timestamp).getTime()), [conversations, currentUser]);
    const [activeConversationId, setActiveConversationId] = useState<string | null>(myConversations[0]?.id || null);
    useEffect(() => { if (!activeConversationId && myConversations.length > 0) { setActiveConversationId(myConversations[0].id); } }, [myConversations, activeConversationId]);
    const activeConversation = useMemo(() => myConversations.find(c => c.id === activeConversationId), [activeConversationId, myConversations]);
    const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!activeConversationId || !currentUser) return;
        const formData = new FormData(e.currentTarget);
        const text = formData.get('message') as string;
        if (!text.trim()) return;
        const newMessage: Message = { id: `m${Date.now()}`, sender: currentUser, text, timestamp: new Date().toISOString() };
        setConversations(prev => prev.map(c => c.id === activeConversationId ? { ...c, messages: [...c.messages, newMessage] } : c));
        e.currentTarget.reset();
    };
    return (
        <div>
            <h2 className="text-2xl font-bold mb-4">Messages</h2>
            <div className="bg-white rounded-lg shadow-md h-[70vh] flex">
                <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
                    {myConversations.map(convo => {
                        const otherParticipant = convo.participants.find(p => p.id !== currentUser.id)!;
                        const lastMessage = convo.messages[convo.messages.length - 1];
                        return (
                            <button key={convo.id} onClick={() => setActiveConversationId(convo.id)} className={`w-full text-left p-4 border-b hover:bg-gray-50 ${activeConversationId === convo.id ? 'bg-teal-50' : ''}`}>
                                <div className="flex items-center gap-3">
                                    <img src={otherParticipant.avatar} alt={otherParticipant.name} className={`w-12 h-12 rounded-full border-2 ${getUserColor(otherParticipant.id)}`} />
                                    <div className="flex-1 overflow-hidden">
                                        <h3 className="font-semibold">{otherParticipant.name}</h3>
                                        <p className="text-sm text-gray-500 truncate">{lastMessage.text}</p>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
                <div className="w-2/3 flex flex-col">
                    {activeConversation ? (
                        <>
                            <div className="p-4 border-b flex items-center gap-3">
                                <img src={activeConversation.participants.find(p => p.id !== currentUser.id)!.avatar} alt="" className={`w-10 h-10 rounded-full border-2 ${getUserColor(activeConversation.participants.find(p => p.id !== currentUser.id)!.id)}`} />
                                <h3 className="font-semibold text-lg">{activeConversation.participants.find(p => p.id !== currentUser.id)!.name}</h3>
                            </div>
                            <div className="flex-1 p-4 overflow-y-auto bg-gray-50 space-y-4">
                                {activeConversation.messages.map(msg => (
                                    <div key={msg.id} className={`flex items-end gap-2 ${msg.sender.id === currentUser.id ? 'justify-end' : 'justify-start'}`}>
                                        {msg.sender.id !== currentUser.id && <img src={msg.sender.avatar} className={`w-8 h-8 rounded-full border-2 ${getUserColor(msg.sender.id)}`} />}
                                        <div className={`max-w-xs md:max-w-md p-3 rounded-2xl ${msg.sender.id === currentUser.id ? 'bg-teal-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none shadow-sm'}`}> <p>{msg.text}</p> </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-4 border-t bg-white">
                                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                                    <input type="text" name="message" placeholder="Type a message..." className="flex-1 block w-full px-3 py-2 bg-gray-100 border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500" />
                                    <button type="submit" className="bg-teal-500 text-white rounded-full w-10 h-10 flex items-center justify-center shadow hover:bg-teal-600"> <i className="fas fa-paper-plane"></i> </button>
                                </form>
                            </div>
                        </>
                    ) : ( <div className="flex-1 flex items-center justify-center text-gray-500">Select a conversation to start chatting.</div> )}
                </div>
            </div>
        </div>
    );
};


  const renderView = () => {
    switch (view) {
      case View.PROFILE: return <ProfileView />;
      case View.MESSAGING: return <MessagingView />;
      case View.EVENTS:
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Community Events</h2>
                 <button onClick={() => setIsEventModalOpen(true)} className="bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600"> <i className="fas fa-plus mr-2"></i>Create Event </button>
            </div>
            {localEvents.length > 0 ? localEvents.map(event => {
              const isJoined = currentUser && event.participants.some(p => p.id === currentUser.id);
              return (
                <div key={event.id} className="bg-white p-4 rounded-lg shadow">
                   <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-lg">{event.title}</h3>
                        <p className="text-gray-600 text-sm"><i className="fas fa-map-marker-alt mr-2"></i>{event.location}</p>
                      </div>
                      <CountdownTimer targetDate={event.eventDate} />
                   </div>
                   <div className="flex items-center gap-2 mt-2 text-sm">
                      <img src={event.creator.avatar} alt={event.creator.name} className={`w-6 h-6 rounded-full border-2 ${getUserColor(event.creator.id)}`} />
                      <span>Created by {event.creator.name}</span>
                  </div>
                   <div className="mt-4 flex justify-end gap-2">
                      <button onClick={() => handleGoogleCalendar(event)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded-lg text-sm hover:bg-gray-300"> <i className="far fa-calendar-alt mr-1"></i> Add to Calendar </button>
                      <button onClick={() => handleJoinEvent(event)} disabled={isJoined} className={`px-3 py-1 rounded-lg text-sm text-white ${isJoined ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-500 hover:bg-green-600'}`}> {isJoined ? 'Joined' : 'Join Event'} </button>
                  </div>
                </div>
              );
            }) : <p className="text-gray-500">No events found in your area.</p>}
          </div>
        );
      case View.BARTER:
        return (
          <div>
            <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
              <h2 className="text-2xl font-bold">Community Exchange</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <label htmlFor="sort-barter" className="text-sm font-medium">Sort by:</label>
                  <select id="sort-barter" value={barterSort} onChange={(e) => setBarterSort(e.target.value as 'newest' | 'expiry')} className="border-gray-300 rounded-md shadow-sm text-sm bg-gray-100 focus:ring-teal-500 focus:border-teal-500">
                    <option value="newest">Newest</option>
                    <option value="expiry">Expiry Date</option>
                  </select>
                </div>
                <AddItemDropdown onSelect={handleOpenItemModal} />
              </div>
            </div>
            {sortedBarterItems.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedBarterItems.map(item => (
                  <div key={item.id} className="bg-white rounded-lg shadow overflow-hidden flex flex-col">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-40 object-cover"/>
                    <div className="p-4 flex flex-col flex-grow">
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold text-lg">{item.name}</h3>
                          {item.type === 'giveaway' && item.category && ( <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${CATEGORY_COLORS[item.category]}`}>{item.category}</span> )}
                        </div>
                        <p className="text-gray-600 text-sm h-10 mt-1">{item.description}</p>
                        {item.expiryDate && <p className="text-xs text-gray-500 mt-1">Expires: {new Date(item.expiryDate).toLocaleDateString()}</p>}
                         <div className="flex items-center gap-2 mt-2 text-sm">
                            <img src={item.owner.avatar} alt={item.owner.name} className={`w-6 h-6 rounded-full border-2 ${getUserColor(item.owner.id)}`} />
                            <span>{item.owner.name}</span>
                        </div>
                        <div className="mt-4 flex-grow flex items-end">
                          {item.type === 'barter' ? ( <button onClick={() => handleOpenTradeModal(item)} className="w-full bg-teal-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-teal-600"> Offer Trade </button> ) : ( <button onClick={() => handleOpenClaimModal(item)} className="w-full bg-indigo-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-indigo-600"> Claim Item </button> )}
                        </div>
                    </div>
                  </div>
                ))}
                </div>
            ) : <p className="text-gray-500">No items found in your area.</p>}
          </div>
        );
      case View.REQUESTS:
        return (
          <div className="space-y-4">
             <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Community Requests</h2>
                 <button onClick={() => setIsRequestModalOpen(true)} className="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-blue-600"> <i className="fas fa-plus mr-2"></i>Add Request </button>
            </div>
            {localTasks.length > 0 ? localTasks.map(task => {
              const userIsCreator = currentUser && task.createdBy.id === currentUser.id;
              const userIsAssignee = currentUser && task.assignedTo?.id === currentUser.id;

              return (
              <div key={task.id} className={`bg-white p-4 rounded-lg shadow border-l-4 ${task.status === TaskStatus.OPEN ? 'border-green-500' : task.status === TaskStatus.IN_PROGRESS ? 'border-orange-400' : 'border-blue-400'}`}>
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="font-bold text-lg">{task.title}</h3>
                        <p className="text-gray-600 text-sm">{task.description}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-500">User who posted this will pay you:</p>
                        <div className="text-lg font-bold text-gray-800">£{task.amount.toFixed(2)}</div>
                    </div>
                </div>
                <div className="flex items-center gap-2 mt-2 text-sm">
                    <img src={task.createdBy.avatar} alt={task.createdBy.name} className={`w-6 h-6 rounded-full border-2 ${getUserColor(task.createdBy.id)}`} />
                    <span>{task.createdBy.name}</span>
                </div>
                 <div className="mt-4 flex justify-between items-center">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${task.status === TaskStatus.OPEN ? 'bg-green-100 text-green-800' : task.status === TaskStatus.IN_PROGRESS ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}`}>{task.status}</span>
                    <div>
                    {task.status === TaskStatus.OPEN && !userIsCreator && <button onClick={() => handleClaimTask(task)} className="bg-blue-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-600"> Claim Task </button>}
                    {task.status === TaskStatus.IN_PROGRESS && userIsAssignee && <button onClick={() => handleMarkAsComplete(task)} className="bg-green-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-green-600"> Mark as Complete </button>}
                    {task.status === TaskStatus.COMPLETED && userIsCreator && <button onClick={() => handleConfirmAndPay(task)} className="bg-teal-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-teal-600"> Confirm & Pay </button> }
                    {task.status === TaskStatus.IN_PROGRESS && userIsCreator && <button disabled className="bg-gray-300 text-gray-500 px-3 py-1 rounded-lg text-sm cursor-not-allowed"> In Progress </button>}
                    </div>
                </div>
              </div>
            )}) : <p className="text-gray-500">No requests found in your area.</p>}
          </div>
        );
      default: // Home
        return (
          <div className="space-y-8">
             <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-2xl font-bold text-gray-800">Welcome back, {currentUser?.name}!</h2>
                <p className="text-gray-600">Here's what's happening in your neighborhood.</p>
            </div>
            
            <div className="p-6 rounded-lg bg-teal-50">
              <div className="flex items-center gap-3 mb-4">
                  <i className="fas fa-calendar-check text-2xl text-teal-600"></i>
                  <h2 className="text-xl font-bold text-teal-800">Happening Soon</h2>
              </div>
              {localEvents.length > 0 ? localEvents.slice(0, 2).map(event => (
                <div key={event.id} className="bg-white p-4 rounded-lg shadow-md mb-3 transition-transform hover:scale-[1.02]">
                  <div className="flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-lg text-gray-800">{event.title}</h3>
                        <p className="text-sm text-gray-600"><i className="fas fa-map-marker-alt mr-1 text-gray-400"></i>{event.location}</p>
                    </div>
                    <CountdownTimer targetDate={event.eventDate} />
                  </div>
                </div>
              )) : <p className="text-gray-500 italic mt-2">No upcoming events in your area.</p>}
            </div>

            <div className="p-6 rounded-lg bg-blue-50">
              <div className="flex items-center gap-3 mb-4">
                <i className="fas fa-tasks text-2xl text-blue-600"></i>
                <h2 className="text-xl font-bold text-blue-800">Open Requests</h2>
              </div>
              {localTasks.filter(t => t.status === TaskStatus.OPEN).length > 0 ? localTasks.filter(t => t.status === TaskStatus.OPEN).slice(0, 3).map(task => (
                <div key={task.id} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center mb-3 transition-transform hover:scale-[1.02]">
                    <div>
                        <h3 className="font-bold text-gray-800">{task.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                            <img src={task.createdBy.avatar} alt={task.createdBy.name} className={`w-5 h-5 rounded-full border ${getUserColor(task.createdBy.id)}`} />
                            <span>{task.createdBy.name}</span>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-500 -mb-1">Payment</p>
                        <div className="text-blue-600 font-bold text-2xl">£{task.amount.toFixed(2)}</div>
                    </div>
                </div>
              )): <p className="text-gray-500 italic mt-2">No open requests in your area.</p>}
            </div>
          </div>
        );
    }
  };

  const LoginScreen: React.FC = () => (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
            <div className="text-center mb-8">
                <i className="fas fa-hands-helping text-5xl text-teal-500"></i>
                <h1 className="text-3xl font-bold text-gray-800 mt-2">Welcome to TownTap</h1>
                <p className="text-gray-500">Connect with your community.</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-6">
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
                    <input type="email" name="email" id="email" required defaultValue="alice@example.com" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500"/>
                </div>
                <div>
                    <label htmlFor="password"  className="block text-sm font-medium text-gray-700">Password</label>
                    <input type="password" name="password" id="password" required defaultValue="password" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500"/>
                </div>
                <button type="submit" className="w-full bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600"> Log In </button>
            </form>
        </div>
    </div>
);

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onMenuClick={() => setIsMenuOpen(true)} currentUser={currentUser} />
      <SideMenu isOpen={isMenuOpen} setView={setView} activeView={view} onClose={() => setIsMenuOpen(false)} onLogout={handleLogout}/>
      <main className="max-w-4xl mx-auto p-4 pb-24">
        {renderView()}
      </main>

      <StripeModal 
        isOpen={isStripeModalOpen}
        onClose={() => { setIsStripeModalOpen(false); setPendingRequest(null); }}
        onPaymentSuccess={handleStripePaymentSuccess}
        amount={pendingRequest?.amount}
       />

       <Modal isOpen={isEventModalOpen} onClose={() => setIsEventModalOpen(false)} title="Create a New Event">
            <form onSubmit={createEvent}>
                <div className="mb-4">
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700">Event Title</label>
                    <input type="text" name="title" id="title" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="e.g. Neighborhood BBQ" />
                </div>
                 <div className="mb-4">
                    <label htmlFor="location" className="block text-sm font-medium text-gray-700">Location</label>
                    <input type="text" name="location" id="location" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="e.g. Community Park" />
                </div>
                <div className="mb-6">
                    <label htmlFor="eventDate" className="block text-sm font-medium text-gray-700">Date and Time</label>
                    <input type="datetime-local" name="eventDate" id="eventDate" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" />
                </div>
                <button type="submit" className="w-full bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600"> Create Event </button>
            </form>
        </Modal>

        <Modal isOpen={isRequestModalOpen} onClose={() => setIsRequestModalOpen(false)} title="Add a New Request">
            <form onSubmit={createRequest}>
                <div className="mb-4">
                    <label htmlFor="req-title" className="block text-sm font-medium text-gray-700">Task Title</label>
                    <input type="text" name="title" id="req-title" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="e.g. Dog walking" />
                </div>
                 <div className="mb-4">
                    <label htmlFor="req-desc" className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea name="description" id="req-desc" required rows={3} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="Provide some details..."></textarea>
                </div>
                <div className="mb-6">
                    <label htmlFor="req-amount" className="block text-sm font-medium text-gray-700">Payment Amount (£)</label>
                    <input type="number" name="amount" id="req-amount" step="0.01" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="e.g. 10.00" />
                </div>
                <button type="submit" className="w-full bg-blue-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-blue-600"> Proceed to Fund Request </button>
            </form>
        </Modal>

        <Modal isOpen={isItemModalOpen} onClose={() => setIsItemModalOpen(false)} title={itemTypeToAdd === 'barter' ? 'Add Item for Barter' : 'Add Item for Giveaway'}>
            <form onSubmit={createItem} className="space-y-4">
                <div>
                    <label htmlFor="item-name" className="block text-sm font-medium text-gray-700">Item Name</label>
                    <input type="text" name="name" id="item-name" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" />
                </div>
                <div>
                    <label htmlFor="item-desc" className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea name="description" id="item-desc" required rows={3} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500"></textarea>
                </div>
                 {itemTypeToAdd === 'giveaway' && (
                    <div>
                        <label htmlFor="item-category" className="block text-sm font-medium text-gray-700">Category</label>
                        <select name="category" id="item-category" required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500">
                            <option>Food</option> <option>Furniture</option> <option>Clothes</option> <option>Other</option>
                        </select>
                    </div>
                )}
                <div>
                    <label htmlFor="item-image" className="block text-sm font-medium text-gray-700">Picture</label>
                    <input type="file" name="image" id="item-image" accept="image/*" className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"/>
                </div>
                <div>
                    <label htmlFor="item-expiry" className="block text-sm font-medium text-gray-700">Expiry Date (optional)</label>
                    <input type="date" name="expiryDate" id="item-expiry" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" />
                </div>
                <button type="submit" className="w-full bg-teal-500 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-teal-600"> Add Item </button>
            </form>
        </Modal>

        <Modal isOpen={isClaimModalOpen} onClose={() => setIsClaimModalOpen(false)} title="Confirm Claim">
          <div className="text-center">
            <p className="text-lg text-gray-600 mb-6">Are you sure you want to claim "{selectedItem?.name}"?</p>
            <div className="flex justify-center gap-4">
              <button onClick={() => setIsClaimModalOpen(false)} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"> Cancel </button>
              <button onClick={handleConfirmClaim} className="px-6 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"> Yes, Claim </button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={isTradeModalOpen} onClose={() => setIsTradeModalOpen(false)} title={`Offer Trade for "${selectedItem?.name}"`}>
            <form onSubmit={handleConfirmTrade}>
                <div className="mb-4">
                    <label htmlFor="tradeOffer" className="block text-sm font-medium text-gray-700">Your Offer</label>
                    <textarea name="tradeOffer" id="tradeOffer" required rows={4} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-teal-500 focus:border-teal-500" placeholder="e.g. I can trade a dozen fresh eggs..."></textarea>
                </div>
                <div className="flex justify-end gap-4">
                   <button type="button" onClick={() => setIsTradeModalOpen(false)} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"> Cancel </button>
                    <button type="submit" className="px-6 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600"> Send Offer </button>
                </div>
            </form>
        </Modal>
    </div>
  );
};

export default App;