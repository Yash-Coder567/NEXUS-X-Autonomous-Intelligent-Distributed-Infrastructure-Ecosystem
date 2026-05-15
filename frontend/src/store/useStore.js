import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // Topology
  nodes: [],
  connections: [],
  setTopology: (data) => set({ nodes: data.nodes || [], connections: data.connections || [] }),
  updateNodes: (nodes) => set({ nodes }),

  // Routing
  currentRoute: null,
  setCurrentRoute: (route) => set({ currentRoute: route }),

  // Metrics
  metrics: null,
  setMetrics: (m) => set({ metrics: m }),

  // Attacks
  attacks: [],
  alerts: [],
  setAttacks: (a) => set({ attacks: a }),
  setAlerts: (a) => set({ alerts: a }),

  // Selected node
  selectedNode: null,
  setSelectedNode: (n) => set({ selectedNode: n }),
}));
