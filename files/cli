import curses
from curses import wrapper
import socket
import time
import getpass

TOTAL_Y = 10
TOTAL_X = 62

hostname = socket.gethostname()
local_ip = socket.gethostbyname(hostname)
whoami = getpass.getuser()

def ClearScreen(stdscr: curses.window):
     stdscr.erase()

def RefreshScreen(stdscr: curses.window):
    stdscr.refresh()

def DrawBorder(last_y,last_x,window: curses.window):
    border_pair = curses.color_pair(1)
    for x in range(last_x):
        window.addstr(0,x,"─")
    #bottom border
    for x in range(last_x):
        window.addstr(last_y,x,"─")
    #left border
    for y in range(last_y):
        window.addstr(y,0,"│")
    #right border
    for y in range(last_y):
            window.addstr(y,last_x,"│")
    window.addstr(0,0,"╭")
    window.addstr(0,last_x,"╮")
    window.addstr(last_y,0,"╰")
    window.insstr(last_y,last_x,"╯")
    #window.addstr(0,2," "+title+" ")
def DrawData(stdscr: curses.window):
     for y in range(TOTAL_Y-2):
        stdscr.addstr(y,2,f"{hostname}@{whoami}")
        stdscr.addstr(y,2,local_ip)
          

def Main(stdscr: curses.window):
    stdscr.clear()
    DrawBorder(TOTAL_Y-1,TOTAL_X-1,stdscr)
    RefreshScreen(stdscr)
    curses.curs_set(0)#invisable cursor

    #draw the data
    stdscr.addstr(1,2,f"{hostname}@{whoami}")
    stdscr.addstr(2,2,local_ip)
    stdscr.getch()

print(hostname)

wrapper(Main)
