/**
 * Dairy Farmer Support Chatbot - Sample Implementation
 * Version 5.0.0
 * 
 * This is a sample implementation showing how to integrate the knowledge base
 * into a chatbot system.
 */

// Load knowledge base modules
const metadata = require('./metadata.json');
const intentPatterns = require('./intent_patterns.json');
const calculationEngine = require('./calculation_engine.json');

// Load English modules (add other languages as needed)
const knowledgeBase = {
  english: {
    breeds: require('./english/breed_information.json'),
    diseases: require('./english/disease_management.json'),
    nutrition: require('./english/nutrition_minerals.json'),
    reproduction: require('./english/reproduction.json'),
    calf: require('./english/calf_management.json'),
    housing: require('./english/housing_management.json'),
    waste: require('./english/waste_management.json'),
    milk: require('./english/milk_production_testing.json'),
    economics: require('./english/milk_quality_economics.json'),
    schemes: require('./english/government_schemes.json'),
    fodder: require('./english/fodder_production.json'),
    records: require('./english/record_keeping.json'),
    emergency: require('./english/emergency_response.json'),
    insurance: require('./english/insurance_loans.json'),
    seasonal: require('./english/seasonal_management.json'),
    organic: require('./english/organic_dairy_farming.json')
  }
};

/**
 * Main chatbot class
 */
class DairyChatbot {
  constructor() {
    this.language = 'english';
    this.conversationContext = {};
  }

  /**
   * Process user query
   */
  async processQuery(query, userId = 'default') {
    try {
      // Detect intent
      const intent = this.detectIntent(query);
      
      // Get or create user context
      if (!this.conversationContext[userId]) {
        this.conversationContext[userId] = { history: [] };
      }
      
      // Process based on intent
      let response;
      switch (intent) {
        case 'calculate_milk_production':
          response = this.handleMilkCalculation(query);
          break;
        case 'calculate_economics':
          response = this.handleProfitCalculation(query);
          break;
        case 'diagnose_health_issue':
          response = this.handleHealthIssue(query);
          break;
        case 'analyze_milk_reduction':
          response = this.handleMilkReduction(query);
          break;
        case 'reproduction_guidance':
          response = this.handleReproduction(query);
          break;
        case 'nutrition_advice':
          response = this.handleNutrition(query);
          break;
        case 'disease_information':
          response = this.handleDisease(query);
          break;
        case 'scheme_information':
          response = this.handleSchemes(query);
          break;
        default:
          response = this.handleGeneralQuery(query);
      }
      
      // Add to conversation history
      this.conversationContext[userId].history.push({
        query: query,
        intent: intent,
        response: response,
        timestamp: new Date()
      });
      
      return response;
      
    } catch (error) {
      console.error('Error processing query:', error);
      return this.getErrorResponse();
    }
  }

  /**
   * Detect intent from user query
   */
  detectIntent(query) {
    const queryLower = query.toLowerCase();
    const patterns = intentPatterns.intent_patterns;
    
    // Check each intent pattern
    for (let intentKey in patterns) {
      const intent = patterns[intentKey];
      for (let pattern of intent.patterns) {
        if (queryLower.includes(pattern.toLowerCase())) {
          return intent.action;
        }
      }
    }
    
    // Check for emergency keywords
    const emergencyKeywords = ['emergency', 'urgent', 'dying', 'can\'t stand', 'bleeding', 'severe'];
    if (emergencyKeywords.some(keyword => queryLower.includes(keyword))) {
      return 'emergency_response';
    }
    
    return 'general_query';
  }

  /**
   * Handle milk production calculation
   */
  handleMilkCalculation(query) {
    // Extract daily milk quantity from query
    const dailyMilk = this.extractNumber(query);
    
    if (!dailyMilk || dailyMilk <= 0 || dailyMilk > 50) {
      return {
        text: "Please provide the daily milk production in liters (e.g., 'My cow gives 12 liters daily')",
        type: 'clarification'
      };
    }
    
    // Calculate using engine
    const monthly = dailyMilk * 30;
    const yearly = dailyMilk * 300;
    
    return {
      text: `Based on ${dailyMilk} liters daily production:\n\n` +
            `📊 Monthly Production: ${monthly} liters (${dailyMilk} × 30)\n` +
            `📊 Yearly Production: ${yearly} liters (${dailyMilk} × 300)\n\n` +
            `Note: Yearly calculation accounts for approximately 60-day dry period.\n\n` +
            `Would you like to calculate profit based on this production?`,
      type: 'calculation',
      data: { daily: dailyMilk, monthly: monthly, yearly: yearly }
    };
  }

  /**
   * Handle profit calculation
   */
  handleProfitCalculation(query) {
    // Extract numbers from query
    const numbers = this.extractAllNumbers(query);
    
    if (numbers.length < 2) {
      return {
        text: "To calculate profit, I need:\n" +
              "1. Daily milk production (liters)\n" +
              "2. Price per liter (₹)\n" +
              "3. Daily feed cost per animal (₹)\n\n" +
              "Example: 'I have 2 cows giving 10 and 12 liters. Price Rs 45. Feed cost Rs 200 per cow.'",
        type: 'clarification'
      };
    }
    
    // Simple extraction (in production, use better NLP)
    const dailyMilk = numbers[0];
    const price = numbers.length > 1 ? numbers[1] : 45;
    const dailyCost = numbers.length > 2 ? numbers[2] : 250;
    
    // Calculate
    const monthlyMilk = dailyMilk * 30;
    const monthlyIncome = monthlyMilk * price;
    const monthlyCost = dailyCost * 30;
    const monthlyProfit = monthlyIncome - monthlyCost;
    
    return {
      text: `💰 Profit Calculation:\n\n` +
            `Daily Milk: ${dailyMilk} liters\n` +
            `Monthly Milk: ${monthlyMilk} liters\n\n` +
            `Monthly Income: ₹${monthlyIncome.toLocaleString()}\n` +
            `Monthly Cost: ₹${monthlyCost.toLocaleString()}\n` +
            `Monthly Profit: ₹${monthlyProfit.toLocaleString()}\n\n` +
            `Profit per liter: ₹${(monthlyProfit / monthlyMilk).toFixed(2)}`,
      type: 'calculation',
      data: { monthlyProfit, monthlyIncome, monthlyCost }
    };
  }

  /**
   * Handle health issue queries
   */
  handleHealthIssue(query) {
    const queryLower = query.toLowerCase();
    const diseases = knowledgeBase.english.diseases.disease_management;
    
    // Check for mastitis symptoms
    if (queryLower.includes('swollen udder') || queryLower.includes('reduced milk') || 
        queryLower.includes('clots in milk')) {
      const mastitis = diseases.mastitis;
      return this.formatDiseaseResponse('Mastitis', mastitis);
    }
    
    // Check for FMD symptoms
    if (queryLower.includes('blisters') || queryLower.includes('mouth') || 
        queryLower.includes('feet') || queryLower.includes('fever')) {
      const fmd = diseases.foot_and_mouth_disease;
      return this.formatDiseaseResponse('Foot and Mouth Disease', fmd);
    }
    
    // Check for milk fever
    if (queryLower.includes('can\'t stand') || queryLower.includes('unable to stand') || 
        queryLower.includes('fell down')) {
      const milkFever = diseases.milk_fever;
      return this.formatDiseaseResponse('Milk Fever', milkFever, true);
    }
    
    // General response
    return {
      text: "Based on the symptoms, I need more specific information:\n\n" +
            "Common issues:\n" +
            "• Mastitis - Swollen udder, reduced milk\n" +
            "• FMD - Blisters, fever, salivation\n" +
            "• Milk Fever - Unable to stand after calving\n" +
            "• Bloat - Swollen left side\n\n" +
            "Please describe the symptoms in detail, or contact your veterinarian immediately if it's an emergency.",
      type: 'information'
    };
  }

  /**
   * Format disease response
   */
  formatDiseaseResponse(diseaseName, diseaseData, isEmergency = false) {
    let text = isEmergency ? '🚨 EMERGENCY - ' : '⚠️ ';
    text += `${diseaseName.toUpperCase()}\n\n`;
    text += `${diseaseData.description}\n\n`;
    
    text += `Symptoms:\n`;
    diseaseData.symptoms.forEach(symptom => {
      text += `• ${symptom}\n`;
    });
    
    text += `\nImmediate Actions:\n`;
    diseaseData.management.slice(0, 5).forEach(action => {
      text += `✓ ${action}\n`;
    });
    
    text += `\n⚠️ IMPORTANT: ${diseaseData.advisory}\n`;
    text += `\nSource: ${diseaseData.source}`;
    
    return {
      text: text,
      type: isEmergency ? 'emergency' : 'health',
      data: diseaseData
    };
  }

  /**
   * Handle general queries
   */
  handleGeneralQuery(query) {
    const queryLower = query.toLowerCase();
    
    // Check for breed information
    if (queryLower.includes('gir') || queryLower.includes('sahiwal') || 
        queryLower.includes('murrah') || queryLower.includes('breed')) {
      return this.handleBreedQuery(query);
    }
    
    // Check for feeding
    if (queryLower.includes('feed') || queryLower.includes('nutrition') || 
        queryLower.includes('what to feed')) {
      return this.handleNutrition(query);
    }
    
    // Default response
    return {
      text: "I can help you with:\n\n" +
            "📊 Calculations:\n" +
            "• Milk production (monthly/yearly)\n" +
            "• Profit calculation\n\n" +
            "🐄 Information:\n" +
            "• Breed information\n" +
            "• Disease management\n" +
            "• Feeding and nutrition\n" +
            "• Reproduction\n" +
            "• Government schemes\n\n" +
            "🚨 Emergency:\n" +
            "• Emergency response guidance\n\n" +
            "What would you like to know?",
      type: 'menu'
    };
  }

  /**
   * Handle breed queries
   */
  handleBreedQuery(query) {
    const breeds = knowledgeBase.english.breeds.breed_information;
    const queryLower = query.toLowerCase();
    
    // Check for specific breed
    if (queryLower.includes('gir')) {
      const gir = breeds.cows.gir;
      return this.formatBreedResponse('Gir Cow', gir);
    }
    
    if (queryLower.includes('murrah')) {
      const murrah = breeds.buffaloes.murrah;
      return this.formatBreedResponse('Murrah Buffalo', murrah);
    }
    
    // List all breeds
    return {
      text: "Available Breed Information:\n\n" +
            "🐄 Cow Breeds:\n" +
            "• Gir - Indigenous, high milk yield\n" +
            "• Sahiwal - Excellent milk producer\n" +
            "• Red Sindhi - Heat tolerant\n" +
            "• HF Crossbred - Very high yield\n\n" +
            "🐃 Buffalo Breeds:\n" +
            "• Murrah - World's best dairy buffalo\n" +
            "• Mehsana - Good for Gujarat\n" +
            "• Jaffarabadi - Heavy breed\n" +
            "• Surti - Compact, high fat\n\n" +
            "Which breed would you like to know about?",
      type: 'information'
    };
  }

  /**
   * Format breed response
   */
  formatBreedResponse(breedName, breedData) {
    let text = `${breedName.toUpperCase()}\n\n`;
    text += `${breedData.description}\n\n`;
    text += `Origin: ${breedData.origin}\n\n`;
    
    text += `Characteristics:\n`;
    for (let key in breedData.characteristics) {
      text += `• ${key.replace('_', ' ')}: ${breedData.characteristics[key]}\n`;
    }
    
    text += `\nAdvantages:\n`;
    breedData.advantages.forEach(adv => {
      text += `✓ ${adv}\n`;
    });
    
    text += `\nManagement Tips:\n`;
    breedData.management_tips.forEach(tip => {
      text += `• ${tip}\n`;
    });
    
    text += `\nSource: ${breedData.source}`;
    
    return {
      text: text,
      type: 'information',
      data: breedData
    };
  }

  /**
   * Handle nutrition queries
   */
  handleNutrition(query) {
    const nutrition = knowledgeBase.english.nutrition.nutrition_minerals;
    const feeding = nutrition.feeding_schedule.milking_animals;
    
    return {
      text: "🌾 FEEDING SCHEDULE FOR MILKING ANIMALS\n\n" +
            `Green Fodder: ${feeding.green_fodder}\n` +
            `Dry Fodder: ${feeding.dry_fodder}\n` +
            `Concentrate: ${feeding.concentrate}\n` +
            `Water: ${feeding.water}\n` +
            `Mineral Mixture: ${feeding.mineral_mixture}\n\n` +
            `Feeding Times: ${feeding.feeding_times}\n` +
            `Sequence: ${feeding.sequence}\n\n` +
            `Note: Concentrate feeding is calculated as 1 kg per 2.5 liters of milk production.\n\n` +
            `Would you like specific concentrate mixture formulation?`,
      type: 'information'
    };
  }

  /**
   * Handle scheme queries
   */
  handleSchemes(query) {
    const schemes = knowledgeBase.english.schemes.government_schemes;
    
    return {
      text: "🏛️ GOVERNMENT SCHEMES FOR DAIRY FARMERS\n\n" +
            "1. National Dairy Plan (NDDB)\n" +
            "   • Free AI services\n   • Subsidized feed\n   • Training programs\n\n" +
            "2. Dairy Entrepreneurship Development\n" +
            "   • 25-33% subsidy on project cost\n   • NABARD loans available\n\n" +
            "3. Livestock Insurance\n" +
            "   • 50% premium subsidy\n   • Coverage against death\n\n" +
            "4. Kisan Credit Card\n" +
            "   • 7% interest rate\n   • Flexible repayment\n\n" +
            "Contact:\n" +
            "• DAHD: 011-23070104\n" +
            "• NDDB: 02692-260148\n" +
            "• NABARD: 022-26539895\n\n" +
            "Visit your nearest animal husbandry office for more details.",
      type: 'information'
    };
  }

  /**
   * Handle reproduction queries
   */
  handleReproduction(query) {
    const reproduction = knowledgeBase.english.reproduction.reproduction;
    const heatDetection = reproduction.heat_detection;
    
    return {
      text: "🐄 HEAT DETECTION & BREEDING\n\n" +
            `Heat Cycle: ${heatDetection.heat_cycle}\n` +
            `Duration: ${heatDetection.duration}\n\n` +
            "Primary Signs:\n" +
            heatDetection.signs.primary.slice(0, 4).map(sign => `• ${sign}`).join('\n') +
            "\n\nBest Time for AI:\n" +
            `Cows: ${heatDetection.best_time_for_ai.cows}\n` +
            `Rule: ${heatDetection.best_time_for_ai.rule}\n\n` +
            `Source: ${reproduction.source}`,
      type: 'information'
    };
  }

  /**
   * Handle milk reduction queries
   */
  handleMilkReduction(query) {
    return {
      text: "📉 COMMON CAUSES OF MILK REDUCTION\n\n" +
            "1. Nutritional Issues:\n" +
            "   • Inadequate feed quantity\n   • Poor quality fodder\n   • Mineral deficiency\n\n" +
            "2. Health Problems:\n" +
            "   • Mastitis\n   • Fever/infection\n   • Worm infestation\n\n" +
            "3. Environmental:\n" +
            "   • Heat stress\n   • Stress/fear\n   • Poor housing\n\n" +
            "4. Reproductive:\n" +
            "   • Pregnancy (late stage)\n   • Approaching dry period\n\n" +
            "5. Management:\n" +
            "   • Irregular milking\n   • Poor milking technique\n\n" +
            "Immediate Actions:\n" +
            "✓ Check feed quantity and quality\n" +
            "✓ Examine udder for mastitis\n" +
            "✓ Ensure adequate water\n" +
            "✓ Check for fever\n" +
            "✓ Consult veterinarian if sudden drop\n\n" +
            "Would you like specific advice on any of these causes?",
      type: 'information'
    };
  }

  /**
   * Get error response
   */
  getErrorResponse() {
    return {
      text: "I apologize, but I encountered an error processing your query. Please try again or rephrase your question.\n\n" +
            "If this is an emergency, please contact your veterinarian immediately.\n" +
            "Emergency Helpline: 1962 (Kisan Call Center)",
      type: 'error'
    };
  }

  /**
   * Extract first number from text
   */
  extractNumber(text) {
    const match = text.match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
  }

  /**
   * Extract all numbers from text
   */
  extractAllNumbers(text) {
    const matches = text.match(/\d+(\.\d+)?/g);
    return matches ? matches.map(n => parseFloat(n)) : [];
  }
}

// Export for use
module.exports = DairyChatbot;

// Example usage
if (require.main === module) {
  const chatbot = new DairyChatbot();
  
  // Test queries
  const testQueries = [
    "My cow gives 12 liters milk daily. How much monthly?",
    "Tell me about Gir cow",
    "My cow has swollen udder and reduced milk",
    "What government schemes are available?",
    "How to detect heat in buffalo?"
  ];
  
  console.log("=== Dairy Chatbot Test ===\n");
  
  testQueries.forEach((query, index) => {
    console.log(`Query ${index + 1}: ${query}`);
    const response = chatbot.processQuery(query, 'test-user');
    console.log(`Response:\n${response.text}\n`);
    console.log("---\n");
  });
}
