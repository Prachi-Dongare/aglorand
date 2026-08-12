"""
NLP service for intent detection and provider matching.
Uses keyword-based rule matching for MVP.
"""

from typing import Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class IntentMatch:
    """Result of intent matching."""
    intent: str
    provider_id: str
    parameters: Dict[str, Any]
    confidence: float = 1.0


class NLPService:
    """NLP service for intent detection and provider matching."""
    
    # Intent mapping with keywords and provider
    INTENT_MAPPING = {
        "weather": {
            "keywords": ["weather", "forecast", "temperature", "climate", "rain", "snow", "sunny"],
            "provider": "premium-weather-api",
            "parameter_extractors": ["city", "location"]
        },
        "market_data": {
            "keywords": ["market", "price", "stock", "crypto", "exchange", "trading", "ticker"],
            "provider": "market-data-api",
            "parameter_extractors": ["symbol", "ticker", "asset"]
        },
        "compute": {
            "keywords": ["gpu", "compute", "processing", "calculation", "ml", "machine learning", "inference"],
            "provider": "gpu-compute-api",
            "parameter_extractors": ["task", "model", "workload"]
        },
        "image": {
            "keywords": ["image", "generate", "create", "draw", "picture", "photo", "visual"],
            "provider": "image-generation-api",
            "parameter_extractors": ["prompt", "style", "description"]
        }
    }
    
    # Common parameter keywords for extraction
    LOCATION_KEYWORDS = ["in", "at", "from", "for"]
    
    def detect_intent(self, message: str) -> IntentMatch:
        """
        Detect intent from natural language message.
        
        Args:
            message: Natural language message
            
        Returns:
            IntentMatch object with detected intent and provider
        """
        message_lower = message.lower()
        
        # Find matching intent based on keywords
        best_match = None
        best_score = 0
        
        for intent, config in self.INTENT_MAPPING.items():
            keywords = config["keywords"]
            matches = sum(1 for keyword in keywords if keyword in message_lower)
            
            if matches > best_score:
                best_score = matches
                best_match = {
                    "intent": intent,
                    "provider": config["provider"],
                    "parameter_extractors": config["parameter_extractors"]
                }
        
        # If no intent found, return generic handler
        if best_match is None:
            return IntentMatch(
                intent="unknown",
                provider_id="general-assistant",
                parameters={},
                confidence=0.0
            )
        
        # Extract parameters from message
        parameters = self._extract_parameters(
            message_lower,
            best_match["parameter_extractors"]
        )
        
        return IntentMatch(
            intent=best_match["intent"],
            provider_id=best_match["provider"],
            parameters=parameters,
            confidence=min(best_score / 2, 1.0)  # Normalize confidence
        )
    
    def _extract_parameters(self, message: str, extractors: list) -> Dict[str, Any]:
        """
        Extract parameters from message based on extractor hints.
        
        Args:
            message: Lowercase message
            extractors: List of parameter names to extract
            
        Returns:
            Dictionary of extracted parameters
        """
        parameters = {}
        words = message.split()
        
        for i, word in enumerate(words):
            for extractor in extractors:
                # Check if word contains extraction hint
                if extractor.lower() in word or word in extractor.lower():
                    # Get next meaningful word as value
                    if i + 1 < len(words):
                        value = words[i + 1].strip('.,?!').title()
                        if value and not value.lower() in ["in", "at", "for", "of", "the"]:
                            parameters[extractor] = value
        
        # Extract location/city from prepositions
        if "city" in extractors or "location" in extractors:
            city = self._extract_location(message)
            if city:
                parameters["city"] = city
        
        return parameters
    
    def _extract_location(self, message: str) -> Optional[str]:
        """
        Extract location/city from message.
        
        Args:
            message: Lowercase message
            
        Returns:
            Extracted city/location or None
        """
        words = message.split()
        
        # Look for location after prepositions
        for i, word in enumerate(words):
            if word in self.LOCATION_KEYWORDS and i + 1 < len(words):
                # Get the next word(s) as location
                location = words[i + 1].strip('.,?!').title()
                if location and not location.lower() in ["a", "the", "and"]:
                    return location
        
        return None
    
    def match_provider(self, intent: str) -> str:
        """
        Get provider ID for detected intent.
        
        Args:
            intent: Intent name
            
        Returns:
            Provider ID
        """
        if intent in self.INTENT_MAPPING:
            return self.INTENT_MAPPING[intent]["provider"]
        return "general-assistant"
