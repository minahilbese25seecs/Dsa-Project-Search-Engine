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



    def add(self, word, count=1):
        """Add a new word, or raise an existing word's count."""
        total = self.counts.get(word, 0) + count # get previous coutn if word is new, use zero
        self.counts[word] = total #save updated total
        entry = (-total, word)  # negative as python sorts smaller values first
        limit = self.limit #limit in local variable for reuse

       