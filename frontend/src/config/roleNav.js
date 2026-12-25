import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Compass,
  Cpu,
  Globe,
  Home,
  Landmark,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Package,
  Radio,
  Route,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User,
  Users,
  Warehouse,
} from 'lucide-react';

export const ROLE_NAV_CONFIG = {
  admin: {
    label: 'Super Admin',
    badge: 'Tier 0',
    color: '#6366f1',
    groups: [
      {
        label: 'System Control',
        items: [
          { to: '/super-admin/dashboard', label: 'Super Admin', icon: Users },
          { to: '/central/dashboard', label: 'Central Admin', icon: Landmark },
          { to: '/analytics/dashboard', label: 'Analyst Studio', icon: BarChart3 },
          { to: '/deployment', label: 'Deployment & Infra', icon: Activity },
          { to: '/roadmap', label: 'Dev Roadmap', icon: Layers },
          { to: '/interactive', label: 'Interactive Lab (10)', icon: Radio },
          { to: '/rbac', label: 'Role Hierarchy', icon: Layers },
        ],
      },
      {
        label: 'Platform Modules',
        items: [
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Intelligence', icon: Route },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  gov_authority: {
    label: 'Government Admin',
    badge: 'Tier 1',
    color: '#0284c7',
    groups: [
      {
        label: 'Governance Portals',
        items: [
          { to: '/central/dashboard', label: 'Central Admin', icon: Landmark },
          { to: '/state/dashboard', label: 'State Admin', icon: Building2 },
          { to: '/district/dashboard', label: 'District Admin', icon: MapPin },
        ],
      },
      {
        label: 'Regional Intelligence',
        items: [
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/accessibility', label: 'Accessibility', icon: Compass },
          { to: '/risk-ai', label: 'Disaster Risk AI', icon: ShieldAlert },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  logistics_manager: {
    label: 'Logistics Operator',
    badge: 'Tier 2',
    color: '#0f766e',
    groups: [
      {
        label: 'Logistics Operations',
        items: [
          { to: '/logistics/dashboard', label: 'Logistics Dashboard', icon: LayoutDashboard },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet', icon: Truck },
          { to: '/routes', label: 'Route Intelligence', icon: Route },
        ],
      },
      {
        label: 'Spatial & Reports',
        items: [
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/warehouse/dashboard', label: 'Warehouse', icon: Warehouse },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  warehouse_manager: {
    label: 'Warehouse Manager',
    badge: 'Tier 2',
    color: '#7c3aed',
    groups: [
      {
        label: 'Depot Management',
        items: [
          { to: '/warehouse/dashboard', label: 'Warehouse', icon: Warehouse },
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/routes', label: 'Route Intelligence', icon: Route },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  emergency_team: {
    label: 'Emergency Officer',
    badge: 'Tier 1',
    color: '#dc2626',
    groups: [
      {
        label: 'Crisis Response',
        items: [
          { to: '/emergency/dashboard', label: 'Emergency', icon: AlertTriangle },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Safe Routes', icon: Route },
          { to: '/warehouse/dashboard', label: 'Depots', icon: Warehouse },
          { to: '/reports', label: 'Road Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  accessibility_officer: {
    label: 'Analyst / Planner',
    badge: 'Tier 1',
    color: '#059669',
    groups: [
      {
        label: 'Analytics & Planning',
        items: [
          { to: '/analytics/dashboard', label: 'Analyst Studio', icon: Cpu },
          { to: '/accessibility', label: 'Accessibility', icon: Compass },
          { to: '/risk-ai', label: 'Risk AI', icon: ShieldAlert },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
  },
  driver: {
    label: 'Transporter / Driver',
    badge: 'Tier 3',
    color: '#d97706',
    groups: [
      {
        label: 'Driver Workspace',
        items: [
          { to: '/driver', label: 'Driver Console', icon: Radio },
          { to: '/routes', label: 'Route Intelligence', icon: Route },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/reports', label: 'Road Reports', icon: ShieldCheck },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
        ],
      },
    ],
  },
  citizen: {
    label: 'Public / Citizen',
    badge: 'Public',
    color: '#2563eb',
    groups: [
      {
        label: 'Public Portal',
        items: [
          { to: '/public', label: 'Public Portal', icon: Globe },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Search', icon: Route },
          { to: '/accessibility', label: 'Accessibility', icon: Compass },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/profile', label: 'Profile', icon: User },
        ],
      },
    ],
  },
  all: {
    label: 'All 20 Pages',
    badge: 'Full',
    color: '#0f766e',
    groups: [
      {
        label: 'Overview & Maps',
        items: [
          { to: '/', label: 'Home', icon: Home },
          { to: '/logistics/dashboard', label: 'Command Center', icon: LayoutDashboard },
          { to: '/interactive', label: 'Interactive Lab (10)', icon: Radio },
          { to: '/map', label: 'GIS Map', icon: MapIcon },
          { to: '/routes', label: 'Route Intelligence', icon: Route },
        ],
      },
      {
        label: 'Admin & Gov Portals',
        items: [
          { to: '/super-admin/dashboard', label: 'Super Admin', icon: Users },
          { to: '/central/dashboard', label: 'Central Admin', icon: Landmark },
          { to: '/state/dashboard', label: 'State Admin', icon: Building2 },
          { to: '/district/dashboard', label: 'District Admin', icon: MapPin },
        ],
      },
      {
        label: 'Operations & Intelligence',
        items: [
          { to: '/logistics/shipments', label: 'Shipments', icon: Package },
          { to: '/logistics/fleet', label: 'Fleet', icon: Truck },
          { to: '/warehouse/dashboard', label: 'Warehouse', icon: Warehouse },
          { to: '/emergency/dashboard', label: 'Emergency', icon: AlertTriangle },
          { to: '/analytics/dashboard', label: 'Analyst', icon: Cpu },
          { to: '/accessibility', label: 'Accessibility', icon: Compass },
          { to: '/reports', label: 'Reports', icon: ShieldCheck },
          { to: '/public', label: 'Public Portal', icon: Globe },
        ],
      },
      {
        label: 'User & System',
        items: [
          { to: '/driver', label: 'Driver Console', icon: Activity },
          { to: '/profile', label: 'Profile', icon: User },
          { to: '/settings', label: 'Settings', icon: Settings },
          { to: '/deployment', label: 'Deployment & Infra', icon: Activity },
          { to: '/roadmap', label: 'Dev Roadmap', icon: Layers },
        ],
      },
    ],
  },
};

export const ROUTE_TITLES = {
  '/dashboard': 'Regional Command Center',
  '/deployment': 'Production Deployment & Infrastructure',
  '/roadmap': 'Interactive Development Roadmap',
  '/interactive': '10-in-1 Interactive Features Lab',
  '/super-admin/dashboard': 'Super Admin Control Center',
  '/central/dashboard': 'Central Government Administrator',
  '/state/dashboard': 'State Government Administrator',
  '/district/dashboard': 'District Administration Officer',
  '/logistics/dashboard': 'Logistics Operations Dashboard',
  '/logistics/shipments': 'Shipment Management',
  '/logistics/fleet': 'Fleet & Vehicle Management',
  '/routes': 'Route Intelligence & Optimizer',
  '/warehouse/dashboard': 'Warehouse & Inventory Dashboard',
  '/emergency/dashboard': 'Emergency / Disaster Management',
  '/analytics/dashboard': 'Data Analyst & What-If Studio',
  '/map': 'Regional GIS Interactive Map',
  '/accessibility': 'Accessibility Intelligence',
  '/reports': 'Reports & Road Condition Verification',
  '/public': 'Citizen / Public Portal',
  '/profile': 'My Profile & Role Access',
  '/settings': 'Platform & Personal Settings',
  '/shipments': 'Logistics & Fleet Management',
  '/warehouse': 'Smart Warehouse & Inventory',
  '/driver': 'Transporter / Driver Console',
  '/risk-ai': 'AI Disaster Risk & Demand Intelligence',
  '/citizen': 'Citizen Services & Shipment Tracker',
  '/emergencies': 'Emergency Response & Rescue Logistics',
  '/gov': 'Central, State & District Government Portals',
  '/architecture': 'Analyst Studio & MERN+AI+GIS Architecture',
  '/rbac': 'Role Hierarchy, RBAC Matrix & Blueprint',
  '/admin': 'System Administration & Audit Logs',
};
