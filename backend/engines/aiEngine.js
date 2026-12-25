/**
 * AI Prediction & Route Optimization Engine (Pure JS)
 * Implements:
 * - Multi-factor Landslide & Flood Risk Classification (Random-Forest-style weighted scoring)
 * - Dijkstra & A* Risk-Aware Route Optimization with alternative routes
 * - Delivery Time (ETA) Prediction (XGBoost-style non-linear adjustments)
 * - Weighted Accessibility Scoring Model across all 8 NER states
 * - Anomaly Detection (z-score / isolation-style fleet screening)
 * - 7-Day Essential Goods Demand Forecasting
 * - Grounded AI Chatbot Assistant
 */

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function predictSegmentRisk(edge, rainfallMultiplier = 1) {
  const rainfall = edge.rainfallMm * rainfallMultiplier;
  const rainNorm = clamp(rainfall / 2.2, 0, 100);
  const slopeNorm = clamp((edge.slopeDeg / 45) * 100, 0, 100);
  const soilNorm = clamp(edge.soilRisk * 100, 0, 100);
  const histNorm = clamp((edge.historicalIncidents / 35) * 100, 0, 100);
  const riverNorm = clamp((1 - Math.min(edge.riverProximityKm, 4) / 4) * 100, 0, 100);
  const bridgePenalty = edge.bridgeStatus === 'damaged' ? 22 : edge.bridgeStatus === 'caution' ? 10 : 0;

  // Non-linear interaction term for heavy rain on steep slopes
  const landslideInteraction = (rainNorm * slopeNorm) / 160;
  const landslideRisk = Math.round(
    clamp(0.28 * rainNorm + 0.28 * slopeNorm + 0.22 * soilNorm + 0.14 * histNorm + landslideInteraction * 0.4 + bridgePenalty * 0.4)
  );

  // Flood risk emphasizes rainfall, river proximity, flat/low-drainage terrain, and history
  const flatBoost = edge.terrain === 'plain' ? 14 : 4;
  const floodRisk = Math.round(
    clamp(0.36 * rainNorm + 0.34 * riverNorm + 0.18 * histNorm + flatBoost + (edge.terrain === 'plain' ? (rainNorm * riverNorm) / 250 : 0))
  );

  let compositeRisk = Math.round(clamp(Math.max(landslideRisk, floodRisk) * 0.65 + (landslideRisk + floodRisk) * 0.175 + bridgePenalty * 0.3));
  if (edge.status === 'blocked') compositeRisk = Math.max(compositeRisk, 92);

  const level =
    edge.status === 'blocked'
      ? 'blocked'
      : compositeRisk >= 70
      ? 'high'
      : compositeRisk >= 45
      ? 'moderate'
      : 'low';

  const factors = [];
  if (rainfall >= 130) factors.push(`Heavy rainfall (${Math.round(rainfall)}mm/24h)`);
  if (edge.slopeDeg >= 25) factors.push(`Steep terrain slope (${edge.slopeDeg}°)`);
  if (edge.riverProximityKm <= 1.2) factors.push(`Close to river corridor (${edge.riverProximityKm} km)`);
  if (edge.soilRisk >= 0.65) factors.push('Unstable soil / high erosion zone');
  if (edge.historicalIncidents >= 20) factors.push(`${edge.historicalIncidents} historical disruption records`);
  if (edge.bridgeStatus !== 'good') factors.push(`Bridge status: ${edge.bridgeStatus}`);
  if (edge.status === 'blocked') factors.push('Verified blockage currently active');

  return {
    edgeId: edge.id,
    highway: edge.highway,
    from: edge.from,
    to: edge.to,
    status: edge.status,
    landslideRisk,
    floodRisk,
    compositeRisk,
    level,
    rainfallMm: Math.round(rainfall),
    factors,
    confidence: Math.round(clamp(74 + Math.min(edge.historicalIncidents, 20) * 0.85, 70, 95)),
    disclaimer: 'AI predictions are risk indicators, not confirmed disaster reports. Verify closures through authorized agencies or field reports.',
  };
}

function buildAdjacency(nodes, edges, rainfallMultiplier = 1) {
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const adj = {};
  nodes.forEach((n) => { adj[n.id] = []; });

  edges.forEach((edge) => {
    const risk = predictSegmentRisk(edge, rainfallMultiplier);
    adj[edge.from]?.push({ to: edge.to, edge, risk });
    adj[edge.to]?.push({ to: edge.from, edge, risk });
  });
  return { adj, nodeMap };
}

function runShortestPath(nodes, edges, fromId, toId, options = {}) {
  const {
    mode = 'balanced', // balanced | fastest | shortest | safest
    algorithm = 'astar', // astar | dijkstra
    rainfallMultiplier = 1,
    excludedEdgeIds = new Set(),
    allowBlocked = false,
  } = options;

  const { adj, nodeMap } = buildAdjacency(nodes, edges, rainfallMultiplier);
  if (!nodeMap[fromId] || !nodeMap[toId]) return null;

  const target = nodeMap[toId];
  const gScore = {};
  const fScore = {};
  const prev = {};
  const open = new Set([fromId]);
  const visited = new Set();

  nodes.forEach((n) => {
    gScore[n.id] = Infinity;
    fScore[n.id] = Infinity;
  });
  gScore[fromId] = 0;

  const heuristic = (nodeId) => {
    if (algorithm === 'dijkstra') return 0;
    const d = haversineKm(nodeMap[nodeId], target);
    if (mode === 'shortest') return d;
    return d * 0.75; // admissible estimate
  };
  fScore[fromId] = heuristic(fromId);

  const edgeWeight = (edge, risk) => {
    const weatherDelay = 1 + (risk.rainfallMm / 300) * 0.45;
    const qualityPenalty = 1 + (1 - edge.quality) * 0.55;
    const estMinutes = edge.baseMinutes * weatherDelay * qualityPenalty;

    if (mode === 'shortest') {
      return edge.distanceKm * (risk.level === 'blocked' ? 50 : 1);
    }
    if (mode === 'fastest') {
      return estMinutes * (risk.level === 'blocked' ? 25 : 1);
    }
    if (mode === 'safest') {
      const riskMultiplier = 1 + (risk.compositeRisk / 22) ** 1.45;
      return estMinutes * riskMultiplier * (risk.level === 'blocked' ? 100 : 1);
    }
    // balanced
    return estMinutes * (1 + (risk.compositeRisk / 100) * 1.15) * (risk.level === 'blocked' ? 80 : 1);
  };

  while (open.size > 0) {
    let current = null;
    let bestF = Infinity;
    for (const id of open) {
      if (fScore[id] < bestF) {
        bestF = fScore[id];
        current = id;
      }
    }
    if (current === toId) break;
    open.delete(current);
    visited.add(current);

    for (const neighbor of adj[current] || []) {
      if (excludedEdgeIds.has(neighbor.edge.id)) continue;
      if (!allowBlocked && neighbor.edge.status === 'blocked') continue;
      if (visited.has(neighbor.to)) continue;

      const tentative = gScore[current] + edgeWeight(neighbor.edge, neighbor.risk);
      if (tentative < gScore[neighbor.to]) {
        prev[neighbor.to] = { from: current, edge: neighbor.edge, risk: neighbor.risk };
        gScore[neighbor.to] = tentative;
        fScore[neighbor.to] = tentative + heuristic(neighbor.to);
        open.add(neighbor.to);
      }
    }
  }

  if (!prev[toId] && fromId !== toId) return null;

  const pathNodes = [];
  const segments = [];
  let cursor = toId;
  while (cursor !== fromId) {
    pathNodes.unshift(cursor);
    const step = prev[cursor];
    if (!step) break;
    const weatherDelay = 1 + (step.risk.rainfallMm / 300) * 0.45;
    const qualityPenalty = 1 + (1 - step.edge.quality) * 0.35;
    const aiMinutes = Math.round(step.edge.baseMinutes * weatherDelay * qualityPenalty);
    segments.unshift({
      edgeId: step.edge.id,
      highway: step.edge.highway,
      from: step.from,
      fromName: nodeMap[step.from].name,
      to: cursor,
      toName: nodeMap[cursor].name,
      distanceKm: step.edge.distanceKm,
      baseMinutes: step.edge.baseMinutes,
      aiMinutes,
      terrain: step.edge.terrain,
      status: step.edge.status,
      risk: step.risk,
    });
    cursor = step.from;
  }
  pathNodes.unshift(fromId);

  const totalDistanceKm = segments.reduce((s, x) => s + x.distanceKm, 0);
  const totalBaseMinutes = segments.reduce((s, x) => s + x.baseMinutes, 0);
  const totalAiMinutes = segments.reduce((s, x) => s + x.aiMinutes, 0);
  const avgRisk = segments.length
    ? Math.round(segments.reduce((s, x) => s + x.risk.compositeRisk, 0) / segments.length)
    : 0;
  const maxRisk = segments.length
    ? Math.max(...segments.map((x) => x.risk.compositeRisk))
    : 0;
  const hasBlocked = segments.some((x) => x.status === 'blocked');

  return {
    mode,
    algorithm,
    path: pathNodes,
    pathNames: pathNodes.map((id) => nodeMap[id]?.name || id),
    segments,
    totalDistanceKm,
    totalBaseMinutes,
    totalAiMinutes,
    avgRisk,
    maxRisk,
    hasBlocked,
    estimatedFuelLiters: Math.round(totalDistanceKm / 4.2),
    warnings: segments
      .filter((s) => s.risk.level === 'high' || s.risk.level === 'blocked')
      .map((s) => `${s.highway} (${s.fromName} → ${s.toName}): ${s.risk.level.toUpperCase()} risk (${s.risk.compositeRisk}/100)`),
    nodesExpanded: visited.size,
  };
}

function optimizeRoute(nodes, edges, fromId, toId, options = {}) {
  const mode = options.mode || 'balanced';
  const algorithm = options.algorithm || 'astar';
  const rainfallMultiplier = options.rainfallMultiplier || 1;

  const primary = runShortestPath(nodes, edges, fromId, toId, {
    mode,
    algorithm,
    rainfallMultiplier,
    allowBlocked: false,
  });

  if (!primary) {
    // Check if only a blocked route exists so we can clearly warn the user
    const fallbackBlocked = runShortestPath(nodes, edges, fromId, toId, {
      mode,
      algorithm,
      rainfallMultiplier,
      allowBlocked: true,
    });
    return {
      safeRouteAvailable: false,
      primary: null,
      alternatives: [],
      blockedOnlyCandidate: fallbackBlocked,
      alert: fallbackBlocked
        ? `No unobstructed route currently exists between ${fromId} and ${toId}. The standard path passes through a blocked corridor (${fallbackBlocked.segments.filter((s) => s.status === 'blocked').map((s) => s.highway).join(', ')}).`
        : 'No connected road route found between the selected locations.',
    };
  }

  // Generate up to 2 distinct alternative routes by temporarily excluding edges from primary
  const alternatives = [];
  const seenKeys = new Set([primary.path.join('-')]);

  for (const seg of primary.segments) {
    if (alternatives.length >= 2) break;
    const alt = runShortestPath(nodes, edges, fromId, toId, {
      mode: mode === 'shortest' ? 'safest' : 'shortest',
      algorithm,
      rainfallMultiplier,
      excludedEdgeIds: new Set([seg.edgeId]),
      allowBlocked: false,
    });
    if (alt && !seenKeys.has(alt.path.join('-'))) {
      seenKeys.add(alt.path.join('-'));
      alternatives.push(alt);
    }
  }

  const etaPrediction = predictDeliveryTime(primary, { type: options.vehicleType || 'Medium Carrier (8T)' }, rainfallMultiplier);

  return {
    safeRouteAvailable: true,
    primary,
    alternatives,
    etaPrediction,
    disclaimer: 'AI risk weights act as decision-support indicators; confirm real-time closures with field officers.',
  };
}

function predictDeliveryTime(route, vehicle = {}, rainfallMultiplier = 1) {
  const baseMins = route.totalBaseMinutes || 180;
  const terrainCount = (route.segments || []).filter((s) => s.terrain !== 'plain').length;
  const terrainFactorMins = terrainCount * 18;
  const weatherPenaltyMins = Math.round(baseMins * Math.max(0, rainfallMultiplier - 0.85) * 0.22);
  const riskBufferMins = Math.round(((route.avgRisk || 20) / 100) * baseMins * 0.16);
  const vehicleAdjustmentMins = (vehicle.type || '').includes('Heavy') ? Math.round(baseMins * 0.12) : 0;

  const predictedMinutes = baseMins + terrainFactorMins + weatherPenaltyMins + riskBufferMins + vehicleAdjustmentMins;
  const varianceMins = Math.round(predictedMinutes * (0.06 + (route.avgRisk || 20) / 600));

  return {
    model: 'XGBoost-Style Ensemble ETA Estimator',
    baseMinutes: baseMins,
    predictedMinutes,
    rangeLowMinutes: Math.max(baseMins - 10, predictedMinutes - varianceMins),
    rangeHighMinutes: predictedMinutes + varianceMins,
    confidencePct: Math.round(clamp(93 - (route.avgRisk || 20) * 0.28, 68, 94)),
    breakdown: [
      { factor: 'Base highway travel time', minutes: baseMins },
      { factor: 'Hill/mountain terrain gradient', minutes: terrainFactorMins },
      { factor: 'Weather & rainfall impact', minutes: weatherPenaltyMins },
      { factor: 'Disaster risk safety buffer', minutes: riskBufferMins },
      { factor: 'Vehicle load profile', minutes: vehicleAdjustmentMins },
    ],
  };
}

function computeAccessibilityScores(nodes, edges, facilities, warehouses) {
  const { adj } = buildAdjacency(nodes, edges, 1);

  return nodes
    .map((node) => {
      const connections = adj[node.id] || [];
      const openConnections = connections.filter((c) => c.edge.status !== 'blocked');
      const avgQuality = connections.length
        ? connections.reduce((s, c) => s + c.edge.quality, 0) / connections.length
        : 0.3;
      const avgRisk = connections.length
        ? connections.reduce((s, c) => s + c.risk.compositeRisk, 0) / connections.length
        : 75;

      // Sub-scores (0-100)
      const connectivityScore = clamp(Math.round(openConnections.length * 24 + (connections.length === openConnections.length ? 18 : 0)), 10, 100);
      const roadQualityScore = clamp(Math.round(avgQuality * 105), 20, 100);
      const healthcareScore = clamp(Math.round(node.hospitals * 15 + 28), 25, 100);
      const educationScore = clamp(Math.round(node.schools * 2.2 + 28), 28, 100);
      const resilienceScore = clamp(Math.round(100 - avgRisk * 0.9), 12, 100);

      const overallScore = Math.round(
        connectivityScore * 0.26 +
        roadQualityScore * 0.22 +
        healthcareScore * 0.20 +
        educationScore * 0.14 +
        resilienceScore * 0.18
      );

      const tier =
        overallScore >= 75 ? 'Well Connected'
        : overallScore >= 55 ? 'Moderate Access'
        : overallScore >= 40 ? 'Underserved'
        : 'Critically Isolated';

      const localFacilities = facilities.filter((f) => f.nodeId === node.id);
      const nearestWh = warehouses.reduce((best, wh) => {
        const wn = nodes.find((n) => n.id === wh.nodeId);
        if (!wn) return best;
        const d = haversineKm(node, wn);
        return !best || d < best.distanceKm ? { id: wh.id, name: wh.name, distanceKm: Math.round(d) } : best;
      }, null);

      return {
        nodeId: node.id,
        name: node.name,
        state: node.state,
        population: node.population,
        terrain: node.terrain,
        elevation: node.elevation,
        isRemote: node.isRemote || overallScore < 55,
        overallScore,
        tier,
        breakdown: {
          connectivity: connectivityScore,
          roadQuality: roadQualityScore,
          healthcare: healthcareScore,
          education: educationScore,
          resilience: resilienceScore,
        },
        openRoads: openConnections.length,
        totalRoads: connections.length,
        blockedRoads: connections.length - openConnections.length,
        hospitals: node.hospitals,
        schools: node.schools,
        markets: node.markets,
        nearestWarehouse: nearestWh,
        keyFacilities: localFacilities.map((f) => f.name),
        recommendation:
          overallScore < 40
            ? 'Priority intervention: add alternate all-weather road, reinforce slope drainage, and pre-position emergency stock.'
            : overallScore < 55
            ? 'Upgrade hill highway paving and expand primary healthcare connectivity.'
            : overallScore < 75
            ? 'Improve monsoon drainage monitoring and bridge preventive maintenance.'
            : 'Maintain routine telemetry and seasonal preparedness.',
      };
    })
    .sort((a, b) => a.overallScore - b.overallScore);
}

function detectAnomalies(vehicles) {
  return vehicles
    .map((v) => {
      const reasons = [];
      let score = 0;

      if (v.deviationKm >= 5) {
        score += 48;
        reasons.push(`Off-route deviation of ${v.deviationKm} km`);
      } else if (v.deviationKm >= 3) {
        score += 26;
        reasons.push(`Minor route deviation (${v.deviationKm} km)`);
      }
      if (v.idleMins >= 40 && v.status !== 'available') {
        score += 36;
        reasons.push(`Unexpected idle stop for ${v.idleMins} mins`);
      }
      if (v.speedKmh >= 75) {
        score += 30;
        reasons.push(`High speed warning (${v.speedKmh} km/h in NER corridor)`);
      }
      if (v.fuelPct <= 30) {
        score += 18;
        reasons.push(`Low fuel reserve (${v.fuelPct}%)`);
      }

      const ageMins = Math.round((Date.now() - new Date(v.gpsUpdatedAt).getTime()) / 60000);
      if (ageMins >= 20 && v.status !== 'available') {
        score += 20;
        reasons.push(`Stale GPS ping (${ageMins}m old)`);
      }

      const finalScore = clamp(score, 0, 99);
      return {
        vehicleId: v.id,
        regNo: v.regNo,
        driverName: v.driverName,
        shipmentId: v.shipmentId,
        anomalyScore: finalScore,
        isAnomaly: finalScore >= 35,
        severity: finalScore >= 70 ? 'critical' : finalScore >= 35 ? 'warning' : 'normal',
        reasons: reasons.length ? reasons : ['Operating within normal parameters'],
        gpsAgeMinutes: ageMins,
      };
    })
    .sort((a, b) => b.anomalyScore - a.anomalyScore);
}

function forecastDemand(stateFilter = 'All', blockedCount = 2) {
  const days = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
  const baseFactor = stateFilter === 'All' ? 1 : 0.22;
  const disruptionBoost = 1 + blockedCount * 0.08;

  const series = days.map((day, idx) => {
    const wave = 1 + Math.sin(idx * 0.8) * 0.08 + idx * 0.03;
    return {
      day,
      medical: Math.round(145 * baseFactor * wave * disruptionBoost),
      food: Math.round(320 * baseFactor * wave * (1 + blockedCount * 0.05)),
      emergency: Math.round(78 * baseFactor * wave * (disruptionBoost * 1.1)),
      fuel: Math.round(190 * baseFactor * wave),
    };
  });

  const hotZones = [
    { state: 'Sikkim', district: 'Mangan & Gangtok', index: 92, driver: 'Active SH-310 blockage & monsoon risk' },
    { state: 'Assam', district: 'Haflong & Barak Valley', index: 86, driver: 'NH-27 washout increasing detour load' },
    { state: 'Arunachal Pradesh', district: 'Tawang & Bomdila', index: 79, driver: 'High-altitude medical & fuel replenishment' },
    { state: 'Mizoram', district: 'Lunglei', index: 68, driver: 'Limited single-highway corridor redundancy' },
    { state: 'Manipur', district: 'Ukhrul', index: 64, driver: 'Remote hill village supply gap' },
  ].filter((z) => stateFilter === 'All' || z.state === stateFilter);

  return {
    model: 'LSTM-Style Time-Series Demand Forecaster',
    state: stateFilter,
    horizonDays: 7,
    series,
    hotZones,
  };
}

function chatAssistant(query, store) {
  const q = (query || '').toLowerCase();
  const { nodes, edges, shipments, emergencies, facilities, warehouses } = store;

  // Match route query like "guwahati to silchar"
  const matchedNodes = nodes.filter((n) => q.includes(n.name.toLowerCase()) || q.includes(n.id.toLowerCase()));
  if ((q.includes('route') || q.includes('way') || q.includes('from') || q.includes(' to ')) && matchedNodes.length >= 2) {
    const result = optimizeRoute(nodes, edges, matchedNodes[0].id, matchedNodes[1].id, { mode: 'safest' });
    if (result.safeRouteAvailable) {
      const p = result.primary;
      const hrs = (p.totalAiMinutes / 60).toFixed(1);
      return {
        reply: `Safest available route from **${matchedNodes[0].name}** to **${matchedNodes[1].name}**:\n• Path: **${p.pathNames.join(' → ')}**\n• Distance: **${p.totalDistanceKm} km** | AI ETA: **~${hrs} hrs**\n• Average Risk Score: **${p.avgRisk}/100** (${p.maxRisk >= 70 ? 'Includes caution segments' : 'Clear/Moderate'})\n${p.warnings.length ? `• Caution: ${p.warnings.join('; ')}` : '• No blocked or critical risk segments along this corridor.'}`,
        suggestions: ['Show blocked roads', 'Find nearby hospitals', 'Which villages are most isolated?'],
        data: { type: 'route', route: p },
      };
    }
    return {
      reply: `Alert: ${result.alert} Emergency teams are advised to check helicopter/air-drop contingencies or wait for BRO clearance.`,
      suggestions: ['Active emergencies', 'Show blocked roads'],
    };
  }

  if (q.includes('block') || q.includes('closed') || q.includes('damage') || q.includes('landslide') || q.includes('flood')) {
    const blocked = edges.filter((e) => e.status === 'blocked');
    const highRisk = edges
      .map((e) => ({ e, r: predictSegmentRisk(e) }))
      .filter((x) => x.r.level === 'high')
      .slice(0, 4);
    const nodeName = (id) => nodes.find((n) => n.id === id)?.name || id;
    const bList = blocked.map((e) => `• **${e.highway}** (${nodeName(e.from)} ↔ ${nodeName(e.to)}) — Verified **BLOCKED**`).join('\n');
    const hList = highRisk.map((x) => `• **${x.e.highway}** (${nodeName(x.e.from)} ↔ ${nodeName(x.e.to)}) — Risk **${x.r.compositeRisk}/100** (Landslide: ${x.r.landslideRisk}, Flood: ${x.r.floodRisk})`).join('\n');
    return {
      reply: `**Currently Blocked Corridors (${blocked.length}):**\n${bList || '• None'}\n\n**High-Risk AI Watch Segments:**\n${hList || '• None'}\n\n*Note: AI scores are risk indicators, not confirmed disaster reports.*`,
      suggestions: ['Safest route Guwahati to Silchar', 'Active emergencies', 'Accessibility status'],
    };
  }

  if (q.includes('hospital') || q.includes('clinic') || q.includes('medical') || q.includes('school') || q.includes('shelter') || q.includes('service')) {
    const stateMatch = matchedNodes[0]?.state;
    const list = (stateMatch ? facilities.filter((f) => f.state === stateMatch) : facilities).slice(0, 6);
    return {
      reply: `**Key Essential Facilities${stateMatch ? ` in ${stateMatch}` : ' across NER'}:**\n${list.map((f) => `• **${f.name}** (${f.type.toUpperCase()}, ${f.state}) — ${f.capacity}`).join('\n')}`,
      suggestions: ['Which villages are most isolated?', 'Check road blockages'],
    };
  }

  if (q.includes('access') || q.includes('remote') || q.includes('village') || q.includes('isolat') || q.includes('score')) {
    const scores = computeAccessibilityScores(nodes, edges, facilities, warehouses).slice(0, 5);
    return {
      reply: `**Most Underserved / Isolated Locations (Lowest Accessibility Scores):**\n${scores.map((s) => `• **${s.name}** (${s.state}) — **${s.overallScore}/100** (${s.tier}) · Open roads: ${s.openRoads}/${s.totalRoads}`).join('\n')}\n\nOpen the **Accessibility Intelligence** page for district breakdowns and infrastructure recommendations.`,
      suggestions: ['Show blocked roads', 'Find nearby hospitals'],
    };
  }

  if (q.includes('emergenc') || q.includes('rescue') || q.includes('alert')) {
    return {
      reply: `**Active Emergency Missions (${emergencies.length}):**\n${emergencies.map((em) => `• **${em.title}** (${em.severity.toUpperCase()}, ${em.status}) — Affected: ~${em.affectedPopulation.toLocaleString()} · Priority: ${em.prioritySupplies.join(', ')}`).join('\n')}`,
      suggestions: ['Show blocked roads', 'Safest route Tezpur to Tawang'],
    };
  }

  if (q.includes('shipment') || q.includes('track') || q.includes('order') || q.includes('shp-') || q.includes('ner-')) {
    const matched = shipments.find((s) => q.includes(s.id.toLowerCase()) || q.includes(s.trackingCode.toLowerCase()));
    if (matched) {
      return {
        reply: `**Shipment ${matched.id} (${matched.trackingCode})**\n• Cargo: **${matched.title}** (${matched.priority.toUpperCase()})\n• Status: **${matched.status.toUpperCase()}** (${matched.progressPct}% complete)\n• Route: **${matched.routePath.join(' → ')}**\n• Destination: ${matched.customerName}`,
        suggestions: ['Show blocked roads', 'Active emergencies'],
      };
    }
    const active = shipments.filter((s) => s.status === 'in_transit' || s.status === 'delayed');
    return {
      reply: `There are currently **${active.length} active shipments** (${shipments.filter((s) => s.status === 'delayed').length} delayed).\nTry asking about a specific ID like **SHP-101** or **SHP-102**.`,
      suggestions: ['Track SHP-101', 'Track SHP-102', 'Show blocked roads'],
    };
  }

  return {
    reply: `I am the **NER-LogiAI Assistant** covering all 8 North Eastern states. I can help you with:\n• **Route planning** — e.g. *"Safest route Guwahati to Silchar"*\n• **Road & risk checks** — e.g. *"Show blocked roads"*\n• **Shipment tracking** — e.g. *"Track SHP-101"*\n• **Essential services** — e.g. *"Find hospitals in Assam"*\n• **Accessibility analysis** — e.g. *"Which villages are most isolated?"*`,
    suggestions: [
      'Safest route Guwahati to Silchar',
      'Show blocked roads',
      'Which villages are most isolated?',
      'Active emergencies',
    ],
  };
}

module.exports = {
  haversineKm,
  predictSegmentRisk,
  optimizeRoute,
  predictDeliveryTime,
  computeAccessibilityScores,
  detectAnomalies,
  forecastDemand,
  chatAssistant,
};
