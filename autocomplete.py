import json
from bisect import insort
from pathlib import Path

from indexing import tokenize

class TrieNode:
    __slots__ = ("children", "top")

    def __init__(self):
        self.children = {}
        self.top = []  # best words under this node


class Autocomplete:
    def __init__(self, limit=5): #keeps 5 suggestions at each prefix node
        self.limit = limit
        self.root = TrieNode() #creates starting node
        self.counts = {}  # word's total document count

    
    