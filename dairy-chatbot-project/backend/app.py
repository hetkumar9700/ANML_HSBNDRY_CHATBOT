"""
Dairy Farmer Support Chatbot - Backend API with RAG
Version: 5.0.0
"""

import os
import sys

# ── MUST be set before Flask is imported ──────────────
# Prevents Flask from walking parent directories looking
# for .env files (which may be corrupt or unrelated).
os.environ['FLASK_SKIP_DOTENV'] = '1'

from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
import google.generativeai as genai
import json
from datetime import datetime
import logging
import traceback
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

# Load OUR .env explicitly (only the one in the backend folder)
try:
    from dotenv import load_dotenv
    _env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    load_dotenv(_env_path, encoding='utf-8', override=True)
except Exception as _e:
    pass  # .env optional — key may already be in environment

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)

# Configure Gemini API
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '').strip()
if not GEMINI_API_KEY:
    logger.warning("GEMINI_API_KEY not set — AI responses will fail")
genai.configure(api_key=GEMINI_API_KEY)

# Load knowledge base with RAG support
class KnowledgeBase:
    def __init__(self):
        self.data = {}
        self.documents = []  # For RAG
        self.vectorizer = None
        self.doc_vectors = None
        self.load_all_data()
        self.build_rag_index()
    
    def load_json_file(self, filepath):
        """Load a JSON file safely"""
        try:
            if not os.path.exists(filepath):
                logger.warning(f"File not found: {filepath}")
                return None
            with open(filepath, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            logger.error(f"Error loading {filepath}: {e}")
            return None
    
    def extract_text_from_module(self, module_data, module_name, language):
        """Extract searchable text from module for RAG"""
        texts = []
        
        if not module_data or 'content' not in module_data:
            return texts
        
        content = module_data['content']
        
        for topic_key, topic_data in content.items():
            if isinstance(topic_data, dict):
                # Extract title and description
                title = topic_data.get('title', '')
                description = topic_data.get('description', '')
                
                # Create document
                doc_text = f"{title}. {description}"
                
                # Add lists and arrays
                for key, value in topic_data.items():
                    if isinstance(value, list):
                        doc_text += " " + " ".join(str(v) for v in value)
                    elif isinstance(value, str) and key not in ['title', 'description', 'source', 'advisory']:
                        doc_text += " " + value
                
                texts.append({
                    'text': doc_text,
                    'module': module_name,
                    'topic': topic_key,
                    'language': language,
                    'metadata': {
                        'title': title,
                        'source': topic_data.get('source', ''),
                        'advisory': topic_data.get('advisory', '')
                    }
                })
        
        return texts
    
    def load_all_data(self):
        """Load all knowledge base files"""
        import os
        # Get the directory where app.py is located
        current_dir = os.path.dirname(os.path.abspath(__file__))
        # Go up TWO levels to get to the parent directory, then to dairy-advisory-system
        parent_dir = os.path.dirname(os.path.dirname(current_dir))
        base_path = os.path.join(parent_dir, 'dairy-advisory-system')
        
        logger.info(f"Looking for knowledge base at: {base_path}")
        
        if not os.path.exists(base_path):
            logger.error(f"Knowledge base not found at: {base_path}")
            logger.info("Trying alternative path...")
            # Try alternative path - same level as backend parent
            alt_path = os.path.join(os.path.dirname(current_dir), '..', 'dairy-advisory-system')
            alt_path = os.path.abspath(alt_path)
            if os.path.exists(alt_path):
                base_path = alt_path
                logger.info(f"Found knowledge base at alternative path: {base_path}")
            else:
                logger.error(f"Knowledge base also not found at: {alt_path}")
                base_path = None
        
        if not base_path:
            logger.warning("Knowledge base not loaded - some features may not work")
            return
        
        # Load system files
        self.data['metadata'] = self.load_json_file(f'{base_path}/metadata.json')
        self.data['calculation_engine'] = self.load_json_file(f'{base_path}/calculation_engine.json')
        self.data['intent_patterns'] = self.load_json_file(f'{base_path}/intent_patterns.json')
        
        # Load English modules
        english_modules = [
            'breed_information', 'calf_management', 'reproduction',
            'disease_management', 'nutrition_minerals', 'housing_management',
            'waste_management', 'milk_production_testing', 'government_schemes',
            'fodder_production', 'record_keeping', 'emergency_response'
        ]
        
        self.data['english'] = {}
        for module in english_modules:
            data = self.load_json_file(f'{base_path}/english/{module}.json')
            if data:
                self.data['english'][module] = data
        
        # Load Hindi modules
        hindi_modules = [
            'breed_information', 'calf_management', 'disease_management',
            'reproduction', 'government_schemes', 'emergency_response'
        ]
        
        self.data['hindi'] = {}
        for module in hindi_modules:
            data = self.load_json_file(f'{base_path}/hindi/{module}.json')
            if data:
                self.data['hindi'][module] = data
        
        # Load Gujarati modules
        gujarati_modules = [
            'breed_information', 'calf_management', 'disease_management',
            'reproduction', 'nutrition_minerals', 'government_schemes', 'emergency_response'
        ]
        
        self.data['gujarati'] = {}
        for module in gujarati_modules:
            data = self.load_json_file(f'{base_path}/gujarati/{module}.json')
            if data:
                self.data['gujarati'][module] = data
        
        logger.info("Knowledge base loaded successfully")
    
    def build_rag_index(self):
        """Build RAG index using TF-IDF vectorization"""
        logger.info("Building RAG index...")
        
        # Extract all documents from all languages
        for language in ['english', 'hindi', 'gujarati']:
            if language in self.data:
                for module_name, module_data in self.data[language].items():
                    docs = self.extract_text_from_module(module_data, module_name, language)
                    self.documents.extend(docs)
        
        if not self.documents:
            logger.warning("No documents found for RAG indexing")
            return
        
        # Create TF-IDF vectors
        texts = [doc['text'] for doc in self.documents]
        self.vectorizer = TfidfVectorizer(max_features=1000, stop_words='english')
        self.doc_vectors = self.vectorizer.fit_transform(texts)
        
        logger.info(f"RAG index built with {len(self.documents)} documents")
    
    def retrieve_relevant_docs(self, query, language='english', top_k=3):
        """Retrieve most relevant documents using RAG"""
        if not self.vectorizer or self.doc_vectors is None:
            return []
        
        try:
            # Vectorize query
            query_vector = self.vectorizer.transform([query])
            
            # Calculate cosine similarity
            similarities = cosine_similarity(query_vector, self.doc_vectors)[0]
            
            # Get top-k indices
            top_indices = np.argsort(similarities)[-top_k:][::-1]
            
            # Filter by language preference
            relevant_docs = []
            for idx in top_indices:
                if similarities[idx] > 0.1:  # Threshold
                    doc = self.documents[idx]
                    # Prefer same language, but include English as fallback
                    if doc['language'] == language or doc['language'] == 'english':
                        relevant_docs.append({
                            'text': doc['text'],
                            'module': doc['module'],
                            'topic': doc['topic'],
                            'score': float(similarities[idx]),
                            'metadata': doc['metadata']
                        })
            
            logger.info(f"Retrieved {len(relevant_docs)} relevant documents for query")
            return relevant_docs[:top_k]
            
        except Exception as e:
            logger.error(f"Error in RAG retrieval: {e}")
            return []

# Initialize knowledge base
kb = KnowledgeBase()

class IntentDetector:
    """Detect user intent from query"""
    
    @staticmethod
    def detect_intent(query):
        """Match query against intent patterns"""
        query_lower = query.lower()
        intent_patterns = kb.data.get('intent_patterns', {}).get('intent_patterns', {})
        
        for intent_name, intent_data in intent_patterns.items():
            patterns = intent_data.get('patterns', [])
            for pattern in patterns:
                if pattern.lower() in query_lower:
                    return {
                        'intent': intent_name,
                        'action': intent_data.get('action'),
                        'confidence': 0.9
                    }
        
        return {
            'intent': 'general_query',
            'action': 'general_response',
            'confidence': 0.5
        }

class Calculator:
    """Handle milk production and economics calculations"""
    
    @staticmethod
    def calculate_milk_production(daily_milk, period='monthly'):
        """Calculate milk production"""
        if period == 'monthly':
            return daily_milk * 30
        elif period == 'yearly':
            return daily_milk * 300
        return daily_milk
    
    @staticmethod
    def calculate_economics(daily_milk, price_per_liter, daily_cost, num_animals=1):
        """Calculate dairy economics"""
        monthly_milk = daily_milk * 30 * num_animals
        monthly_income = monthly_milk * price_per_liter
        monthly_cost = daily_cost * 30 * num_animals
        monthly_profit = monthly_income - monthly_cost
        
        return {
            'monthly_milk_liters': monthly_milk,
            'monthly_income': monthly_income,
            'monthly_cost': monthly_cost,
            'monthly_profit': monthly_profit,
            'profit_per_animal': monthly_profit / num_animals,
            'break_even_price': monthly_cost / monthly_milk if monthly_milk > 0 else 0
        }

class ResponseGenerator:
    """Generate responses using Gemini API with knowledge base"""
    
    @staticmethod
    def create_system_prompt(language='english'):
        """Create system prompt with knowledge base context"""
        prompt = f"""You are a professional dairy farming advisor specializing in cow and buffalo farming in India.

RESPONSE STYLE - VERY IMPORTANT:
- Keep responses SHORT and CONCISE (3-5 paragraphs maximum)
- Write in a natural, conversational tone like you're talking to a farmer face-to-face
- Use simple, clear language without excessive formatting
- Avoid making responses look like copied documentation
- Be warm, helpful, and practical
- Get to the point quickly - farmers are busy
- Only include the most important information
- Use bullet points ONLY for critical steps (max 3-5 points)
- Don't overuse bold, italics, or special characters

IMPORTANT GUIDELINES:
1. Provide accurate, practical advice based on the knowledge base
2. Mention data sources naturally: "According to NDDB..." or "ICAR research shows..."
3. For medical issues, ALWAYS advise consulting a licensed veterinarian
4. NEVER provide specific medicine dosages
5. Use simple, farmer-friendly language
6. Focus on immediate action steps
7. Include only the most important prevention measures
8. Mention government schemes only when directly relevant

LANGUAGE: Respond in {language}

KNOWLEDGE BASE AVAILABLE:
Breed Information, Calf Management, Reproduction, Disease Management, Nutrition, Housing, Waste Management, Milk Production, Government Schemes, Fodder Production, Record Keeping, Emergency Response

Always end medical advice naturally with: "Please consult a licensed veterinarian for proper diagnosis and treatment."

Remember: Keep it SHORT, PRACTICAL, and CONVERSATIONAL. Farmers need quick, actionable advice.
"""
        return prompt
    
    @staticmethod
    def get_relevant_context_rag(query, language='english'):
        """Get relevant context using RAG (Retrieval-Augmented Generation)"""
        # Retrieve relevant documents
        relevant_docs = kb.retrieve_relevant_docs(query, language, top_k=3)
        
        if not relevant_docs:
            return ""
        
        # Format context from retrieved documents
        context = "\n\n=== RETRIEVED KNOWLEDGE (RAG) ===\n"
        for i, doc in enumerate(relevant_docs, 1):
            context += f"\n[Document {i}] (Relevance: {doc['score']:.2f})\n"
            context += f"Module: {doc['module']}\n"
            context += f"Topic: {doc['topic']}\n"
            if doc['metadata'].get('title'):
                context += f"Title: {doc['metadata']['title']}\n"
            context += f"Content: {doc['text'][:500]}...\n"  # Limit text length
            if doc['metadata'].get('source'):
                context += f"Source: {doc['metadata']['source']}\n"
        
        context += "\n=== END RETRIEVED KNOWLEDGE ===\n"
        return context
    
    @staticmethod
    def format_response(response_text):
        """Format response to be more natural and less like copied text"""
        import re
        
        # Remove excessive markdown formatting
        # Remove multiple asterisks (bold/italic overuse)
        response_text = re.sub(r'\*\*\*+', '', response_text)
        
        # Convert excessive bullet points to natural paragraphs
        # If there are too many bullets in a row, it looks copied
        lines = response_text.split('\n')
        formatted_lines = []
        bullet_count = 0
        
        for line in lines:
            stripped = line.strip()
            # Check if line is a bullet point
            if stripped.startswith(('*', '-', '•')) or re.match(r'^\d+\.', stripped):
                bullet_count += 1
            else:
                bullet_count = 0
            
            formatted_lines.append(line)
        
        response_text = '\n'.join(formatted_lines)
        
        # Remove excessive spacing
        response_text = re.sub(r'\n{3,}', '\n\n', response_text)
        
        # Clean up source citations at the end if they look too formal
        response_text = re.sub(r'(DAHD|NDDB|ICAR|NABARD)\s*\n*$', '', response_text)
        
        return response_text.strip()
    
    @staticmethod
    def generate_response(query, language='english', chat_history=None):
        """Generate response using Gemini API with RAG"""
        try:
            # Detect intent
            intent_result = IntentDetector.detect_intent(query)
            intent = intent_result['intent']
            
            # Handle calculations
            if intent in ['milk_calculation', 'profit_calculation']:
                return ResponseGenerator.handle_calculation(query, intent, language)
            
            # Create system prompt
            system_prompt = ResponseGenerator.create_system_prompt(language)
            
            # Get relevant context using RAG
            rag_context = ResponseGenerator.get_relevant_context_rag(query, language)
            
            # Build full prompt with RAG context
            full_prompt = f"{system_prompt}\n\n{rag_context}\n\nUSER QUERY: {query}\n\nProvide a helpful, accurate response based on the retrieved knowledge:"
            
            # Generate response with Gemini
            try:
                model = genai.GenerativeModel('gemini-flash-latest')
                response = model.generate_content(full_prompt)
                response_text = response.text
                
                # Clean up response to make it more natural
                response_text = ResponseGenerator.format_response(response_text)
                
            except Exception as gemini_error:
                logger.error(f"Gemini API error: {gemini_error}")
                logger.error(traceback.format_exc())
                return {
                    'success': False,
                    'error': 'AI service temporarily unavailable',
                    'response': 'I apologize, but I am having trouble connecting to the AI service. Please check your API key and try again. If the problem persists, the API might be rate-limited.',
                    'timestamp': datetime.now().isoformat()
                }
            
            return {
                'success': True,
                'response': response_text,
                'intent': intent,
                'language': language,
                'sources': ['DAHD', 'NDDB', 'ICAR', 'NABARD'],
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error generating response: {e}")
            logger.error(traceback.format_exc())
            return {
                'success': False,
                'error': str(e),
                'response': f'I apologize, but I encountered an error: {str(e)}. Please try again or contact support.',
                'timestamp': datetime.now().isoformat()
            }
    
    @staticmethod
    def handle_calculation(query, intent, language):
        """Handle calculation queries"""
        try:
            # Extract numbers from query
            import re
            numbers = [float(n) for n in re.findall(r'\d+\.?\d*', query)]
            
            if intent == 'milk_calculation' and len(numbers) >= 1:
                daily_milk = numbers[0]
                monthly = Calculator.calculate_milk_production(daily_milk, 'monthly')
                yearly = Calculator.calculate_milk_production(daily_milk, 'yearly')
                
                response = f"""📊 Milk Production Calculation:

Daily Milk: {daily_milk} liters
Monthly Milk: {monthly} liters (daily × 30)
Yearly Milk: {yearly} liters (daily × 300)

Note: Yearly calculation accounts for dry period.

Source: NDDB, ICAR guidelines"""
                
            elif intent == 'profit_calculation' and len(numbers) >= 3:
                daily_milk = numbers[0]
                price = numbers[1] if len(numbers) > 1 else 45
                daily_cost = numbers[2] if len(numbers) > 2 else 250
                num_animals = int(numbers[3]) if len(numbers) > 3 else 1
                
                result = Calculator.calculate_economics(daily_milk, price, daily_cost, num_animals)
                
                response = f"""💰 Dairy Economics Calculation:

Number of Animals: {num_animals}
Monthly Milk Production: {result['monthly_milk_liters']} liters
Monthly Income: ₹{result['monthly_income']:,.2f}
Monthly Cost: ₹{result['monthly_cost']:,.2f}
Monthly Profit: ₹{result['monthly_profit']:,.2f}
Profit per Animal: ₹{result['profit_per_animal']:,.2f}
Break-even Price: ₹{result['break_even_price']:.2f}/liter

Source: NDDB economic guidelines"""
            else:
                response = "Please provide complete information for calculation. Example: 'Calculate profit for 15 liters daily milk at ₹45 per liter with ₹250 daily cost'"
            
            return {
                'success': True,
                'response': response,
                'intent': intent,
                'language': language,
                'calculation': True,
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Calculation error: {e}")
            return {
                'success': False,
                'error': 'Calculation error',
                'response': 'Please provide valid numbers for calculation.',
                'timestamp': datetime.now().isoformat()
            }

# API Routes

@app.route('/')
def index():
    """Serve the frontend"""
    return send_file('../frontend/index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files"""
    return send_from_directory('../frontend', path)

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'version': '5.0.0',
        'service': 'Dairy Farmer Support Chatbot',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/chat', methods=['POST'])
def chat():
    """Main chat endpoint"""
    try:
        data = request.json
        query = data.get('message', '')
        language = data.get('language', 'english').lower()
        chat_history = data.get('history', [])
        
        if not query:
            return jsonify({
                'success': False,
                'error': 'No message provided'
            }), 400
        
        # Generate response
        response = ResponseGenerator.generate_response(query, language, chat_history)
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Chat endpoint error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/knowledge-base/<language>/<module>', methods=['GET'])
def get_knowledge_base(language, module):
    """Get specific knowledge base module"""
    try:
        data = kb.data.get(language, {}).get(module)
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'Module not found'
            }), 404
        
        return jsonify({
            'success': True,
            'module': module,
            'language': language,
            'data': data
        })
        
    except Exception as e:
        logger.error(f"Knowledge base error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/calculate', methods=['POST'])
def calculate():
    """Calculation endpoint"""
    try:
        data = request.json
        calc_type = data.get('type', 'milk')
        
        if calc_type == 'milk':
            daily_milk = float(data.get('daily_milk', 0))
            period = data.get('period', 'monthly')
            result = Calculator.calculate_milk_production(daily_milk, period)
            
            return jsonify({
                'success': True,
                'type': 'milk_production',
                'result': result,
                'unit': 'liters'
            })
            
        elif calc_type == 'economics':
            daily_milk = float(data.get('daily_milk', 0))
            price = float(data.get('price_per_liter', 45))
            daily_cost = float(data.get('daily_cost', 250))
            num_animals = int(data.get('num_animals', 1))
            
            result = Calculator.calculate_economics(daily_milk, price, daily_cost, num_animals)
            
            return jsonify({
                'success': True,
                'type': 'economics',
                'result': result
            })
        
        else:
            return jsonify({
                'success': False,
                'error': 'Invalid calculation type'
            }), 400
            
    except Exception as e:
        logger.error(f"Calculation error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/languages', methods=['GET'])
def get_languages():
    """Get available languages"""
    return jsonify({
        'success': True,
        'languages': [
            {'code': 'english', 'name': 'English', 'coverage': '100%'},
            {'code': 'hindi', 'name': 'हिंदी', 'coverage': '58%'},
            {'code': 'gujarati', 'name': 'ગુજરાતી', 'coverage': '33%'}
        ]
    })

@app.route('/api/modules', methods=['GET'])
def get_modules():
    """Get available modules"""
    return jsonify({
        'success': True,
        'modules': [
            'breed_information',
            'calf_management',
            'reproduction',
            'disease_management',
            'nutrition_minerals',
            'housing_management',
            'waste_management',
            'milk_production_testing',
            'government_schemes',
            'fodder_production',
            'record_keeping',
            'emergency_response'
        ]
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False, use_reloader=False)
