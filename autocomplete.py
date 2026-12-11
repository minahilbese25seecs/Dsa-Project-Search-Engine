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

        node = self.root #start at beginning of word
        for letter in word: #traverse each letter
            child = node.children.get(letter)
            if child is None:
                child = TrieNode()
                node.children[letter]=child #one new node created
            node = child
            top = node.top #five best compelte suggestions for node's prefix

            for i, (_, w) in enumerate(top):  # delete word’s old entry before adding its updated count.
                if w == word:
                    del top[i]
                    break
            if len(top) < limit or entry < top[-1]:
                insort(top, entry)  #insert while keeping list sorted
                if len(top) > limit: #remove the worst suggestion
                    top.pop()

    @classmethod
    def from_index(cls, data_folder, limit=5):
        """Build from lexicon.json + inverted_index.jsonl.
        A word's count is how many job postings contain it."""
        data_folder = Path(data_folder)
        with open(data_folder / "lexicon.json", encoding="utf-8") as f:
            id_to_word = {i: w for w, i in json.load(f).items()} #reverses the lexicon(ID->word)
        ac = cls(limit) #limit of 5
        with open(data_folder / "inverted_index.jsonl", encoding="utf-8") as f:
            for line in f:
                record = json.loads(line)
                ac.add(id_to_word[record["w"]], len(record["p"]) // 4) #word and document count
        return ac

    
    def suggest(self, text, limit=None): #takes the user's text
        """Complete the LAST word of what the user typed."""
        words = tokenize(text)
        if not words:
            return []
        node = self.root
        for letter in words[-1]:
            node = node.children.get(letter)
            if node is None:
                return []
        top = node.top
        return [w for _, w in (top if limit is None else top[:limit])] #if no limit applied whole cache else takes only first limit enteries
